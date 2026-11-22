#!/usr/bin/env python3
"""
UniPilot AI — Google Flow Manual Authentication Script
Part of Phase 3: Google Flow Settings & Persistent Sessions

SECURITY & COMPLIANCE REQUIREMENTS (phase3.md & SECURITY.md):
1. Launches a VISIBLE browser window on the student's Windows desktop.
2. Allows the student to manually authenticate with their Google account.
3. NEVER collects, automates, or prompts for Google passwords.
4. Allows student to complete Two-Step Verification, security prompts, or CAPTCHA manually.
5. NEVER uses stealth plugins, anti-detection patches, or fingerprint spoofing.
6. Once authentication is detected, captures browser storage state (cookies & origins).
7. Outputs clean JSON result to stdout or designated output file.
8. Ensures clean browser termination on success, timeout, cancellation, or error.
"""

import sys
import os
import json
import time
import argparse
import signal
import re

DEFAULT_ENTRY_URL = "https://labs.google/flow"
DEFAULT_TIMEOUT_SECONDS = 180  # 3 minutes for student to complete login and 2FA

def parse_args():
    parser = argparse.ArgumentParser(description="UniPilot AI Google Flow Manual Authentication Launcher")
    parser.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT_SECONDS, help="Timeout in seconds")
    parser.add_argument("--entry-url", type=str, default=DEFAULT_ENTRY_URL, help="Initial navigation URL")
    parser.add_argument("--output-file", type=str, default=None, help="Optional file path to write result JSON")
    return parser.parse_args()

def output_result(result_data, output_file=None):
    """Outputs JSON payload safely to stdout and/or output file."""
    json_str = json.dumps(result_data)
    if output_file:
        try:
            with open(output_file, "w", encoding="utf-8") as f:
                f.write(json_str)
        except Exception as e:
            sys.stderr.write(f"[google_flow_auth] Error writing output file: {str(e)}\n")
    # Always print JSON line preceded by UNIPILOT_AUTH_RESULT: marker for unambiguous parsing by Node.js
    print(f"UNIPILOT_AUTH_RESULT:{json_str}", flush=True)

def extract_account_email(page, cookies):
    """
    Attempts to extract the authenticated user's account email without scraping unnecessary data.
    Returns email string if reliably found, otherwise None.
    """
    try:
        # Check standard Google profile indicators
        selectors = [
            'a[aria-label*="@"]',
            'div[aria-label*="@"]',
            '[data-email]',
            'button[aria-label*="@"]',
            'div.gb_l[aria-label*="@"]'
        ]
        for sel in selectors:
            try:
                elem = page.query_selector(sel)
                if elem:
                    val = elem.get_attribute('data-email') or elem.get_attribute('aria-label') or elem.inner_text()
                    if val:
                        match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', val)
                        if match:
                            return match.group(0).lower()
            except Exception:
                continue
    except Exception:
        pass
    return None

def main():
    args = parse_args()
    timeout = args.timeout
    entry_url = args.entry_url
    output_file = args.output_file

    playwright_instance = None
    browser = None
    context = None

    def cleanup_and_exit(exit_code=0):
        try:
            if context:
                context.close()
        except Exception:
            pass
        try:
            if browser:
                browser.close()
        except Exception:
            pass
        try:
            if playwright_instance:
                playwright_instance.stop()
        except Exception:
            pass
        sys.exit(exit_code)

    def handle_signal(sig, frame):
        sys.stderr.write(f"[google_flow_auth] Process interrupted by signal {sig}\n")
        output_result({
            "success": False,
            "error": "USER_CANCELLED",
            "message": "Authentication process was cancelled."
        }, output_file)
        cleanup_and_exit(1)

    signal.signal(signal.SIGINT, handle_signal)
    signal.signal(signal.SIGTERM, handle_signal)

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        output_result({
            "success": False,
            "error": "PLAYWRIGHT_NOT_INSTALLED",
            "message": "Playwright is not installed in the Python runtime."
        }, output_file)
        sys.exit(1)

    try:
        playwright_instance = sync_playwright().start()
        # Launch visible browser on student's desktop
        browser = playwright_instance.chromium.launch(
            headless=False,
            args=[
                '--window-size=1280,850',
                '--disable-infobars',
            ]
        )
        context = browser.new_context(
            viewport={'width': 1280, 'height': 800},
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"
        )
        page = context.new_page()

        # Navigate to Google Flow entry point
        try:
            page.goto(entry_url, wait_until='domcontentloaded', timeout=45000)
        except Exception as e:
            # If navigation times out, try navigating directly to Google Accounts sign-in
            try:
                page.goto("https://accounts.google.com/", wait_until='domcontentloaded', timeout=30000)
            except Exception:
                pass

        start_time = time.time()
        authenticated = False
        captured_storage = None
        account_email = None

        # Polling loop: Wait for user to complete manual login and 2FA
        while time.time() - start_time < timeout:
            # Check if user closed the browser window manually
            try:
                if page.is_closed() or not browser.is_connected():
                    output_result({
                        "success": False,
                        "error": "BROWSER_CLOSED",
                        "message": "Browser window was closed before authentication was completed."
                    }, output_file)
                    cleanup_and_exit(0)
            except Exception:
                output_result({
                    "success": False,
                    "error": "BROWSER_CLOSED",
                    "message": "Browser was disconnected."
                }, output_file)
                cleanup_and_exit(0)

            current_url = page.url or ""
            cookies = context.cookies()
            cookie_names = {c.get('name') for c in cookies}

            # Check for authentic Google session cookies
            has_core_session = (
                ('SID' in cookie_names and 'HSID' in cookie_names) or
                ('__Secure-3PSID' in cookie_names) or
                ('__Secure-1PSID' in cookie_names)
            )

            # Check if current URL is outside the active credential challenge flow
            not_on_challenge = (
                'challenge' not in current_url and
                'identifier' not in current_url and
                'pwd' not in current_url and
                'signin/v2' not in current_url
            )

            # Check if authenticated into Google Flow or Google Account home
            is_flow_or_google_home = (
                'labs.google' in current_url or
                'myaccount.google.com' in current_url or
                'google.com' in current_url
            )

            if has_core_session and not_on_challenge and is_flow_or_google_home:
                # Wait 2 seconds for any final session cookies or tokens to settle
                time.sleep(2)
                try:
                    captured_storage = context.storage_state()
                    account_email = extract_account_email(page, cookies)
                    authenticated = True
                    break
                except Exception as e:
                    sys.stderr.write(f"[google_flow_auth] Error capturing storage: {str(e)}\n")

            time.sleep(1.5)

        if authenticated and captured_storage:
            output_result({
                "success": True,
                "sessionData": captured_storage,
                "accountEmail": account_email,
                "authenticatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            }, output_file)
            cleanup_and_exit(0)
        else:
            output_result({
                "success": False,
                "error": "AUTH_TIMEOUT",
                "message": f"Authentication timed out after {timeout} seconds without completing sign-in."
            }, output_file)
            cleanup_and_exit(0)

    except Exception as e:
        output_result({
            "success": False,
            "error": "EXECUTION_ERROR",
            "message": str(e)
        }, output_file)
        cleanup_and_exit(1)

if __name__ == "__main__":
    main()
