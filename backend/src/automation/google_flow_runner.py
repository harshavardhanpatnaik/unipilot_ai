#!/usr/bin/env python3
"""
UniPilot AI — Google Flow Image Generation Automation Runner
Phase 1: Deterministic Project Reuse + Background Playwright Execution

EXECUTION WORKFLOW:
1. Launch Chromium persistent context using student's isolated profile.
   - Executes in background (headless=True by default, no visible window).
2. Direct Navigation / Project Reuse Strategy:
   - Priority 1: If --project-id is supplied, navigate directly to https://flow.google.com/project/<project_id>.
     Verify workspace is ready.
   - Priority 2: If no project ID or direct navigation fails (404/deleted), navigate to https://flow.google.com/.
     Inspect existing project cards (a[aria-label="Open project"], a[href*="/project/"]).
     If no projects exist, emit NO_PROJECTS_AVAILABLE error and STOP. Never click "New project".
     Select most recent project, emit project_selected event, and open it.
   - Priority 3: Persisted project ID will be used for subsequent requests.
3. Dismiss 'Introducing Omni' popup and 'Untitled session' close button if present.
4. Verify composer is ready ('What do you want to create?').
5. Record pre-existing image sources on the canvas to avoid false positives.
6. Ensure Agent mode is OFF.
7. Open settings popover, select Image mode, aspect ratio, model, and generation count.
8. Close settings popover via Escape to clear cdk-overlay-backdrop.
9. Enter prompt and submit generation ('Start generation').
10. Wait for genuine NEW generated image card(s) (not in pre-existing set).
11. Hover on card, open three-dot menu -> Download Original size (1K).
12. Validate image file header magic bytes (PNG/JPEG/WebP) and file size (> 1KB).
13. Emit structured UNIPILOT_EVENT JSON stream to Node.js backend.
14. Ensure complete cleanup of browser processes and locks upon exit.
"""

import sys
import os
import re
import json
import time
import argparse
import signal
import subprocess
from pathlib import Path

CHROME_CANDIDATE_PATHS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
    os.path.expandvars(r"%PROGRAMFILES%\Google\Chrome\Application\chrome.exe"),
]

def find_installed_chrome():
    """Finds installed Google Chrome executable on the host."""
    for p in CHROME_CANDIDATE_PATHS:
        if os.path.isfile(p):
            return p
    try:
        cmd = ["where.exe", "chrome.exe"] if sys.platform == "win32" else ["which", "google-chrome"]
        out = subprocess.check_output(cmd, stderr=subprocess.DEVNULL).decode().strip()
        lines = [l.strip() for l in out.splitlines() if l.strip()]
        if lines and os.path.isfile(lines[0]):
            return lines[0]
    except Exception:
        pass
    return None

def clean_stale_locks(profile_dir):
    """Removes stale Chrome lock files and terminates any orphan Chrome process holding the profile."""
    pid_file = os.path.join(profile_dir, "unipilot_browser.pid")
    if os.path.isfile(pid_file):
        try:
            with open(pid_file, "r") as f:
                pid = int(f.read().strip())
            if sys.platform == "win32":
                subprocess.run(["taskkill", "/F", "/PID", str(pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            else:
                os.kill(pid, signal.SIGKILL)
        except Exception:
            pass

    for lock_name in ["SingletonLock", "SingletonCookie", "SingletonSocket"]:
        lock_path = os.path.join(profile_dir, lock_name)
        if os.path.exists(lock_path):
            try:
                os.remove(lock_path)
            except OSError:
                pass

def emit_event(event_type, **kwargs):
    """Emits a structured JSON event to stdout for Node.js backend streaming."""
    payload = {"event": event_type, **kwargs}
    print(f"UNIPILOT_EVENT:{json.dumps(payload)}", flush=True)

def parse_args():
    parser = argparse.ArgumentParser(description="UniPilot Google Flow Runner")
    parser.add_argument("--profile-dir", required=True, help="User's dedicated Chrome profile directory")
    parser.add_argument("--output-dir", required=True, help="Output directory to save downloaded images")
    parser.add_argument("--prompt", required=True, help="Image prompt text")
    parser.add_argument("--model", default="Nano Banana 2.1", help="Model name")
    parser.add_argument("--aspect-ratio", default="16:9", help="Aspect ratio (16:9, 4:3, 1:1, etc.)")
    parser.add_argument("--count", type=int, default=1, help="Image count (1-4)")
    parser.add_argument("--timeout", type=int, default=180, help="Overall timeout in seconds")
    parser.add_argument("--project-id", default=None, help="Configured existing Google Flow project ID to reuse")
    parser.add_argument("--headless", default="true", help="Run browser in background headless mode (default: true)")
    return parser.parse_args()

def validate_image_header(file_path):
    """Validates that a file starts with valid PNG, JPEG, or WebP magic bytes and is > 1KB."""
    if not os.path.isfile(file_path):
        return False, None
    size = os.path.getsize(file_path)
    if size < 1024:
        return False, None

    with open(file_path, "rb") as f:
        head = f.read(16)

    # PNG: \x89PNG\r\n\x1a\n
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return True, "image/png"
    # JPEG: \xff\xd8\xff
    if head.startswith(b"\xff\xd8\xff"):
        return True, "image/jpeg"
    # WebP: RIFF....WEBP
    if head.startswith(b"RIFF") and b"WEBP" in head:
        return True, "image/webp"

    return False, None

def main():
    args = parse_args()
    profile_dir = os.path.abspath(args.profile_dir)
    output_dir = os.path.abspath(args.output_dir)
    os.makedirs(output_dir, exist_ok=True)

    is_headless = str(args.headless).strip().lower() in ["true", "1", "yes"]

    chrome_path = find_installed_chrome()
    if not chrome_path:
        emit_event("failed", error="Google Chrome executable not found on host.", code="CHROME_NOT_FOUND")
        sys.exit(1)

    clean_stale_locks(profile_dir)

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        emit_event("failed", error="Playwright is not installed in Python runtime.", code="PLAYWRIGHT_NOT_INSTALLED")
        sys.exit(1)

    context = None

    def cleanup():
        nonlocal context
        if context:
            try:
                context.close()
            except Exception:
                pass
        clean_stale_locks(profile_dir)

    def handle_signal(sig, frame):
        emit_event("cancelled", message="Image generation cancelled by user.")
        cleanup()
        sys.exit(0)

    signal.signal(signal.SIGINT, handle_signal)
    signal.signal(signal.SIGTERM, handle_signal)

    # -------------------------------------------------------------
    # STEP 1: LAUNCH CHROME IN BACKGROUND (HEADLESS PERSISTENT CONTEXT)
    # -------------------------------------------------------------
    emit_event("state_change", status="opening_flow", message="Initializing Google Flow background session...")

    try:
        with sync_playwright() as p:
            launch_args = [
                "--no-first-run",
                "--no-default-browser-check",
                "--disable-blink-features=AutomationControlled",
            ]
            if not is_headless:
                launch_args.append("--start-maximized")

            context = p.chromium.launch_persistent_context(
                user_data_dir=profile_dir,
                executable_path=chrome_path,
                headless=is_headless,
                viewport={"width": 1440, "height": 900} if is_headless else None,
                args=launch_args,
                ignore_default_args=["--enable-automation"],
                accept_downloads=True,
            )

            page = context.pages[0] if context.pages else context.new_page()
            page.add_init_script("Object.defineProperty(navigator, 'webdriver', {get: () => undefined})")
            page.set_default_timeout(args.timeout * 1000)

            # -------------------------------------------------------------
            # STEP 2 & 3: DETERMINISTIC PROJECT REUSE & NAVIGATION
            # -------------------------------------------------------------
            project_opened = False
            active_project_id = (args.project_id or "").strip()

            # Strategy Priority 1: Direct navigation to configured project ID
            if active_project_id:
                target_url = f"https://flow.google.com/project/{active_project_id}"
                sys.stderr.write(f"Attempting direct navigation to configured project: {target_url}\n")
                try:
                    page.goto(target_url, wait_until="domcontentloaded", timeout=35000)
                    time.sleep(3)

                    # Check for sign-in redirect
                    if "accounts.google.com" in page.url:
                        emit_event(
                            "failed",
                            error="Google Flow authentication required or session expired. Please connect your Google account in Settings.",
                            code="SESSION_EXPIRED"
                        )
                        cleanup()
                        sys.exit(1)

                    # Verify that we are on a valid project workspace
                    if "/project/" in page.url:
                        prompt_box_check = page.locator('div[aria-label="What do you want to create?"], [data-testid="flow-workspace"], textarea:visible').first
                        if prompt_box_check.is_visible(timeout=8000):
                            project_opened = True
                            emit_event(
                                "project_selected",
                                projectId=active_project_id,
                                projectUrl=page.url,
                                projectName="",
                                reused=True,
                                status="opening_flow",
                                message=f"Reusing configured Google Flow project: {active_project_id}"
                            )
                except Exception as e:
                    sys.stderr.write(f"Direct project navigation failed or unavailable: {e}\n")

            # Strategy Priority 2 & 3: Inspect existing project cards if no project ID or direct nav failed
            if not project_opened:
                sys.stderr.write("Navigating to https://flow.google.com/ to inspect existing projects...\n")
                try:
                    page.goto("https://flow.google.com/", wait_until="domcontentloaded", timeout=40000)
                    time.sleep(3)
                except Exception as e:
                    emit_event("failed", error=f"Failed to navigate to Google Flow: {str(e)}", code="NAVIGATION_FAILED")
                    cleanup()
                    sys.exit(1)

                # Check if sign-in is required
                if "accounts.google.com" in page.url:
                    emit_event(
                        "failed",
                        error="Google Flow authentication required or session expired. Please connect your Google account in Settings.",
                        code="SESSION_EXPIRED"
                    )
                    cleanup()
                    sys.exit(1)

                # Handle marketing/about page if redirected
                if "about" in page.url.lower():
                    create_flow_btn = page.locator('text="Create with Google Flow"').first
                    if create_flow_btn.is_visible(timeout=4000):
                        create_flow_btn.click()
                        page.wait_for_load_state("domcontentloaded")
                        time.sleep(3)

                if "accounts.google.com" in page.url:
                    emit_event(
                        "failed",
                        error="Google Flow authentication required or session expired. Please connect your Google account in Settings.",
                        code="SESSION_EXPIRED"
                    )
                    cleanup()
                    sys.exit(1)

                # Look for existing project links: a[aria-label="Open project"], a[href*="/project/"]
                project_links = page.locator('a[aria-label="Open project"], a[href*="/project/"]')
                try:
                    project_links.first.wait_for(state="visible", timeout=15000)
                except Exception:
                    pass

                count_links = project_links.count()
                if count_links == 0:
                    # NEVER click "New project" during normal image generation
                    emit_event(
                        "failed",
                        error="No existing Google Flow projects were found in your account. Please create at least one project in Google Flow first.",
                        code="NO_PROJECTS_AVAILABLE"
                    )
                    cleanup()
                    sys.exit(1)

                # Select the most recent existing project (the first project card)
                chosen_link = project_links.first
                href = chosen_link.get_attribute("href") or ""
                match = re.search(r'/project/([a-zA-Z0-9_-]+)', href)
                selected_id = match.group(1) if match else None

                selected_name = ""
                try:
                    card_parent = chosen_link.locator('xpath=./ancestor::div[contains(@class, "project") or contains(@class, "card") or @role="listitem"]').first
                    if card_parent.is_visible():
                        selected_name = card_parent.inner_text().strip().split("\n")[0][:60]
                except Exception:
                    pass

                if selected_id:
                    target_project_url = f"https://flow.google.com/project/{selected_id}"
                    emit_event(
                        "project_selected",
                        projectId=selected_id,
                        projectUrl=target_project_url,
                        projectName=selected_name,
                        reused=True,
                        status="opening_flow",
                        message=f"Reusing existing Google Flow project: {selected_name or selected_id}"
                    )
                    sys.stderr.write(f"Directly navigating to discovered project: {target_project_url}\n")
                    try:
                        page.goto(target_project_url, wait_until="domcontentloaded", timeout=35000)
                        time.sleep(3)
                        project_opened = True
                    except Exception as nav_e:
                        sys.stderr.write(f"Direct nav to discovered project failed ({nav_e}), attempting click fallback...\n")
                        chosen_link.click()
                        time.sleep(4)
                        project_opened = True

            # Wait for project workspace to be ready
            try:
                workspace_elem = page.locator('div[aria-label="What do you want to create?"], [data-testid="flow-workspace"], textarea:visible, div[contenteditable="true"]:visible').first
                workspace_elem.wait_for(state="visible", timeout=20000)
            except Exception as we_err:
                sys.stderr.write(f"Workspace readiness notice: {we_err}\n")

            # -------------------------------------------------------------
            # STEP 5: HANDLE OMNI INTRODUCTION POPUP IF PRESENT
            # -------------------------------------------------------------
            omni_btn = page.locator('button:has-text("Get started")').first
            try:
                if omni_btn.is_visible(timeout=3000):
                    omni_btn.click()
                    time.sleep(1)
            except Exception:
                pass

            # -------------------------------------------------------------
            # STEP 6: CLOSE INTRODUCTORY SESSION PANEL IF PRESENT
            # -------------------------------------------------------------
            session_close_btn = page.locator('button[aria-label="Close"]').first
            try:
                if session_close_btn.is_visible(timeout=3000):
                    session_close_btn.click()
                    time.sleep(1)
            except Exception:
                pass

            # -------------------------------------------------------------
            # STEP 7: RECORD PRE-EXISTING IMAGES ON CANVAS
            # -------------------------------------------------------------
            # Crucial for project reuse: track images that were already on canvas before this generation!
            pre_existing_srcs = set()
            try:
                for im in page.locator('img').all():
                    s = im.get_attribute("src") or ""
                    if s and not ("googleusercontent.com/a/" in s or "avatar" in s or "googlelogo" in s):
                        pre_existing_srcs.add(s)
            except Exception:
                pass

            # -------------------------------------------------------------
            # STEP 8: CONFIGURE COMPOSER & TURN AGENT OFF
            # -------------------------------------------------------------
            emit_event("state_change", status="configuring", message="Configuring generation mode, model, and aspect ratio...")

            # Flow Agent toggle (button[aria-label="Flow Agent"] or button:has-text("Agent"))
            try:
                agent_btn = page.locator('button[aria-label="Flow Agent"], button:has-text("Agent")').first
                if agent_btn.is_visible(timeout=4000):
                    cls = agent_btn.get_attribute("class") or ""
                    aria_checked = agent_btn.get_attribute("aria-checked") or ""
                    btn_text = agent_btn.inner_text().strip()
                    if "checked" in cls or aria_checked == "true" or "spark_off" not in btn_text:
                        agent_btn.click()
                        time.sleep(0.8)
            except Exception as e:
                sys.stderr.write(f"Agent toggle notice: {e}\n")

            # -------------------------------------------------------------
            # STEP 9: OPEN SETTINGS POPOVER & APPLY PARAMETERS
            # -------------------------------------------------------------
            settings_trigger = page.locator('button[aria-label="Settings trigger"]').first
            try:
                settings_trigger.wait_for(state="visible", timeout=10000)
                settings_trigger.click()
                time.sleep(1.2)

                # 1. Ensure Image mode
                try:
                    img_tab = page.locator('flow-toggles[aria-label="Mode"] button:has-text("Image"), .cdk-overlay-pane button:has-text("Image")').first
                    if img_tab.is_visible(timeout=3000):
                        if img_tab.get_attribute("aria-checked") != "true":
                            img_tab.click()
                            time.sleep(0.4)
                except Exception as mode_err:
                    sys.stderr.write(f"Mode selection notice: {mode_err}\n")

                # 2. Ensure Aspect Ratio (16:9, 4:3, 1:1, 3:4, 9:16)
                req_ratio = (args.aspect_ratio or "16:9").strip()
                try:
                    ratio_group = page.locator('flow-toggles[aria-label="Aspect ratio"]').first
                    if ratio_group.is_visible(timeout=3000):
                        ratio_btn = ratio_group.locator(f'button:has-text("{req_ratio}")').first
                        if ratio_btn.is_visible(timeout=2000):
                            if ratio_btn.get_attribute("aria-checked") != "true":
                                ratio_btn.click()
                                time.sleep(0.4)
                                if ratio_btn.get_attribute("aria-checked") != "true":
                                    parent_toggle = ratio_group.locator(f'mat-button-toggle:has-text("{req_ratio}")').first
                                    parent_toggle.click()
                                    time.sleep(0.4)
                    else:
                        ratio_btn = page.locator(f'.cdk-overlay-pane button:has-text("{req_ratio}")').first
                        if ratio_btn.is_visible(timeout=3000):
                            ratio_btn.click()
                            time.sleep(0.3)
                except Exception as ratio_err:
                    sys.stderr.write(f"Aspect ratio selection notice: {ratio_err}\n")

                # 3. Ensure Model Selection (Nano Banana Pro, Nano Banana 2 Lite, Nano Banana 2.1)
                req_model = (args.model or "Nano Banana Pro").strip()
                try:
                    model_dropdown = page.locator('.cdk-overlay-pane button[aria-label="Select model family"], .cdk-overlay-pane button:has-text("Nano Banana")').first
                    if model_dropdown.is_visible(timeout=4000):
                        cur_model_txt = model_dropdown.inner_text().strip()
                        if req_model not in cur_model_txt:
                            model_dropdown.click()
                            time.sleep(0.8)

                            menu_panel = page.locator('[role="menu"].flow-model-picker-panel, .mat-mdc-menu-panel, [role="menu"]').first
                            menu_panel.wait_for(state="visible", timeout=6000)

                            target_option = menu_panel.locator(f'[role="menuitem"]:has-text("{req_model}"), button:has-text("{req_model}"), span:has-text("{req_model}")').first
                            if not target_option.is_visible(timeout=3000):
                                emit_event(
                                    "failed",
                                    error=f"Requested model '{req_model}' not found in Google Flow model menu.",
                                    code="MODEL_NOT_FOUND"
                                )
                                cleanup()
                                sys.exit(1)

                            target_option.click()
                            time.sleep(0.8)
                except Exception as model_err:
                    sys.stderr.write(f"Model selection notice: {model_err}\n")

                # 4. Ensure Generation Count (x1, x2, x3, x4)
                req_count = args.count if args.count in [1, 2, 3, 4] else 1
                try:
                    count_btn = page.locator(f'flow-toggles[aria-label="Count"] button:has-text("x{req_count}"), .cdk-overlay-pane button:has-text("x{req_count}")').first
                    if count_btn.is_visible(timeout=2000):
                        if count_btn.get_attribute("aria-checked") != "true":
                            count_btn.click()
                            time.sleep(0.3)
                except Exception as count_err:
                    sys.stderr.write(f"Count selection notice: {count_err}\n")

                # -------------------------------------------------------------
                # STEP 10: CLOSE SETTINGS POPOVER (Clear popovers & menus)
                # -------------------------------------------------------------
                page.keyboard.press("Escape")
                time.sleep(0.5)
                if page.locator('.settings-content:visible, [role="menu"]:visible').count() > 0:
                    page.keyboard.press("Escape")
                    time.sleep(0.5)

                time.sleep(0.5)

            except Exception as e:
                emit_event("failed", error=f"Settings configuration error: {str(e)}", code="SETTINGS_CONFIG_ERROR")
                cleanup()
                sys.exit(1)

            # Ensure we are in the main media workspace (not Character/Scene sub-editor)
            try:
                done_btn = page.locator('button:has-text("Done"), button[aria-label="Back"], button:has(mat-icon:has-text("arrow_back"))').first
                if done_btn.is_visible(timeout=1500):
                    done_btn.click()
                    time.sleep(1)
                all_media = page.locator('mat-mdc-list-item:has-text("All media")').first
                if all_media.is_visible(timeout=1500):
                    all_media.click()
                    time.sleep(1)
            except Exception:
                pass

            # -------------------------------------------------------------
            # STEP 11: ENTER PROMPT VIA NATIVE KEYBOARD TYPING
            # -------------------------------------------------------------
            emit_event("state_change", status="submitting_prompt", message="Entering prompt into Google Flow...")

            prompt_box = page.locator('.ProseMirror, flow-rich-text-editor div[contenteditable="true"]').first
            try:
                prompt_box.wait_for(state="visible", timeout=12000)
            except Exception:
                prompt_box = page.locator('div[aria-label="What do you want to create?"]:visible, textarea:visible').first
                prompt_box.wait_for(state="visible", timeout=5000)

            if not prompt_box.is_visible():
                emit_event(
                    "failed",
                    error="Prompt input editor not found in Google Flow workspace.",
                    code="PROMPT_INPUT_NOT_FOUND"
                )
                cleanup()
                sys.exit(1)

            prompt_box.click()
            time.sleep(0.3)
            prompt_box.focus()
            time.sleep(0.2)

            # Select-all and clear any existing text or placeholder
            page.keyboard.press("Control+A")
            page.keyboard.press("Backspace")
            time.sleep(0.2)

            # Native keyboard typing ensures ProseMirror/Angular internal models update naturally
            page.keyboard.type(args.prompt, delay=15)
            time.sleep(0.8)

            # Verification that text actually entered the editor
            entered_text = prompt_box.inner_text().strip()
            if not entered_text or entered_text == "\n":
                sys.stderr.write("Retrying prompt typing into rich text editor...\n")
                prompt_box.click()
                prompt_box.focus()
                time.sleep(0.3)
                page.keyboard.type(args.prompt, delay=20)
                time.sleep(0.8)

            # -------------------------------------------------------------
            # STEP 12: SUBMIT GENERATION
            # -------------------------------------------------------------
            emit_event("state_change", status="generating", message="Submitting prompt and awaiting generation...")

            start_btn = page.locator('button[aria-label="Start generation"], button[aria-label="Submit"]').first
            submitted = False

            try:
                # Wait for start button to become enabled after typing
                for _ in range(10):
                    if start_btn.is_visible() and start_btn.is_enabled():
                        break
                    time.sleep(0.3)

                if start_btn.is_visible() and start_btn.is_enabled():
                    start_btn.click()
                    submitted = True
                else:
                    prompt_box.press("Enter")
                    submitted = True
            except Exception as submit_err:
                sys.stderr.write(f"Submit click notice: {submit_err}\n")
                prompt_box.press("Enter")
                submitted = True

            time.sleep(2)

            # -------------------------------------------------------------
            # STEP 13: WAIT FOR NEW GENERATED IMAGE(S) & DETECT FAILURES
            # -------------------------------------------------------------
            start_gen_time = time.time()
            max_wait_seconds = args.timeout
            found_card = None

            emit_event("state_change", status="generating", message="Google Flow is generating your image...")

            while time.time() - start_gen_time < max_wait_seconds:
                # Immediate check for bot detection / unusual activity block
                try:
                    unusual_tile = page.locator('text="We noticed some unusual activity"').first
                    if unusual_tile.is_visible():
                        emit_event(
                            "failed",
                            error="Google Flow detected browser automation / unusual activity. Use stealth settings.",
                            code="FLOW_UNUSUAL_ACTIVITY"
                        )
                        cleanup()
                        sys.exit(1)

                    failed_tile = page.locator('flow-tile:has-text("Failed"), .tile:has-text("Failed"), [role="listitem"]:has-text("Failed")').first
                    if failed_tile.is_visible():
                        err_text = failed_tile.inner_text().strip().replace("\n", " ")
                        emit_event(
                            "failed",
                            error=f"Google Flow generation failed on canvas: {err_text[:120]}",
                            code="GENERATION_FAILED_ON_CANVAS"
                        )
                        cleanup()
                        sys.exit(1)

                    error_elem = page.locator('[role="alert"]:visible, .error-banner:visible').first
                    if error_elem.is_visible():
                        err_msg = error_elem.inner_text().strip()
                        emit_event("failed", error=f"Google Flow error: {err_msg}", code="GENERATION_REJECTED")
                        cleanup()
                        sys.exit(1)

                    policy_elem = page.locator('text="Policy violation"').first
                    if policy_elem.is_visible():
                        err_msg = policy_elem.inner_text().strip()
                        emit_event("failed", error=f"Google Flow error: {err_msg}", code="GENERATION_REJECTED")
                        cleanup()
                        sys.exit(1)
                except Exception:
                    pass

                # Check for newly generated image card on canvas (ignoring pre_existing_srcs)
                visible_imgs = page.locator('img:visible').all()
                for im in visible_imgs:
                    try:
                        src = im.get_attribute("src") or ""
                        if not src or src in pre_existing_srcs:
                            continue
                        # Must NOT be an avatar, logo, or icon
                        if "googleusercontent.com/a/" in src or "avatar" in src or "googlelogo" in src:
                            continue
                        w = im.evaluate("el => el.naturalWidth || el.width || 0")
                        h = im.evaluate("el => el.naturalHeight || el.height || 0")
                        if w > 200 and h > 150:
                            found_card = im
                            break
                    except Exception:
                        pass

                if found_card:
                    break
                time.sleep(2)

            if not found_card:
                emit_event(
                    "failed",
                    error="Image generation timed out after waiting for Google Flow output.",
                    code="GENERATION_TIMEOUT"
                )
                cleanup()
                sys.exit(1)

            # -------------------------------------------------------------
            # STEP 14 & 15: DOWNLOAD GENERATED IMAGE (Direct Fetch & Menu Fallback)
            # -------------------------------------------------------------
            emit_event("state_change", status="downloading", message="Downloading original resolution image...")

            dest_filename = f"flow_gen_{int(time.time()*1000)}.png"
            dest_path = os.path.join(output_dir, dest_filename)
            downloaded_files = []

            # Primary Strategy: Fast, reliable direct authenticated fetch via session cookies
            try:
                img_src = found_card.get_attribute("src") or ""
                if img_src.startswith("http"):
                    sys.stderr.write(f"Fetching generated image directly via authenticated session: {img_src[:80]}...\n")
                    res = page.request.get(img_src)
                    if res.status == 200:
                        body = res.body()
                        with open(dest_path, "wb") as f:
                            f.write(body)
                        valid, mime = validate_image_header(dest_path)
                        if valid:
                            downloaded_files.append({
                                "path": dest_path,
                                "mime": mime,
                                "size": os.path.getsize(dest_path),
                            })
                            sys.stderr.write(f"Direct fetch successful: {mime}, {len(body)} bytes\n")
            except Exception as fb_err:
                sys.stderr.write(f"Direct fetch notice: {fb_err}\n")

            # Secondary Strategy: Three-dot menu -> Download -> Original size / 1K
            if not downloaded_files:
                try:
                    time.sleep(1)
                    found_card.hover()
                    time.sleep(1)

                    card_container = found_card.locator('xpath=./ancestor::div[contains(@class, "card") or contains(@class, "media") or contains(@class, "item") or contains(@class, "tile")]').first
                    if not card_container.is_visible():
                        card_container = found_card.locator('xpath=./../..').first

                    more_btn = card_container.locator('button[aria-label*="more" i], button[aria-label*="menu" i], button:has-text("more_vert")').first
                    if not more_btn.is_visible():
                        more_btn = page.locator('button:has-text("more_vert"):visible').first

                    more_btn.click()
                    time.sleep(1.2)

                    dl_menu = page.locator('.cdk-overlay-pane button:has-text("Download"), [role="menuitem"]:has-text("Download")').first
                    dl_menu.hover()
                    time.sleep(1)

                    orig_btn = page.locator('.cdk-overlay-pane button:has-text("Original size"), .cdk-overlay-pane button:has-text("1K"), [role="menuitem"]:has-text("Original size"), [role="menuitem"]:has-text("1K")').first

                    with page.expect_download(timeout=15000) as dl_info:
                        if orig_btn.is_visible(timeout=3000):
                            orig_btn.click()
                        else:
                            dl_menu.click()
                    dl = dl_info.value
                    dl.save_as(dest_path)

                    valid, mime = validate_image_header(dest_path)
                    if valid:
                        downloaded_files.append({
                            "path": dest_path,
                            "mime": mime,
                            "size": os.path.getsize(dest_path),
                        })
                except Exception as dl_err:
                    sys.stderr.write(f"Three-dot menu download error: {dl_err}\n")

            # -------------------------------------------------------------
            # STEP 16 & 17: VERIFY AND EMIT COMPLETION
            # -------------------------------------------------------------
            if not downloaded_files:
                emit_event(
                    "failed",
                    error="Image was generated by Google Flow, but could not be downloaded or verified.",
                    code="DOWNLOAD_FAILED"
                )
                cleanup()
                sys.exit(1)

            emit_event(
                "completed",
                files=downloaded_files,
                model=args.model,
                aspectRatio=args.aspect_ratio,
                count=len(downloaded_files),
                prompt=args.prompt
            )

            time.sleep(2)
            cleanup()
            sys.exit(0)

    except Exception as e:
        emit_event("failed", error=f"Automation runner exception: {str(e)}", code="RUNNER_EXCEPTION")
        cleanup()
        sys.exit(1)

if __name__ == "__main__":
    main()
