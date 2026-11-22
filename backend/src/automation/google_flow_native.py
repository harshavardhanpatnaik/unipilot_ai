#!/usr/bin/env python3
"""
UniPilot AI — Google Flow Native Chrome Launcher & Session Verifier
Part of Phase 3: Approach 4 (Dedicated Isolated Profile)

SECURITY & ARCHITECTURAL COMPLIANCE:
1. Launches the student's INSTALLED Google Chrome executable natively as a regular desktop process.
2. Uses a completely dedicated, isolated user-data-dir per UniPilot student (~/.unipilot/profiles/<userId>).
3. NEVER touches, reads, or copies the student's personal Chrome profile.
4. ABSOLUTELY ZERO Playwright, DevTools protocol, remote debugging pipes, or automation flags.
   (Google Accounts permits standard sign-in without "This browser or app may not be secure").
5. Verifies authentication by inspecting the isolated profile's SQLite Cookies database for genuine Google session cookies.
6. Does NOT mark as connected merely because Chrome was opened or a profile directory exists.
7. Cookie values and encrypted payloads are NEVER queried, read, logged, or returned.
8. Allows targeted termination of ONLY the UniPilot-launched Chrome instance on cancel/disconnect.
"""

import sys
import os
import json
import argparse
import subprocess
import shutil
import sqlite3
import tempfile
import time
from pathlib import Path

DEFAULT_ENTRY_URL = "https://flow.google.com"
PID_FILENAME = "unipilot_browser.pid"

# Standard Google Chrome installation paths on Windows
CHROME_CANDIDATE_PATHS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
    os.path.expandvars(r"%PROGRAMFILES%\Google\Chrome\Application\chrome.exe"),
]

def find_installed_chrome():
    """Locates the installed Google Chrome executable on the system."""
    for path in CHROME_CANDIDATE_PATHS:
        if os.path.isfile(path):
            return path
    # Try finding via where.exe on Windows or which on POSIX
    try:
        cmd = ["where.exe", "chrome.exe"] if sys.platform == "win32" else ["which", "google-chrome"]
        where_out = subprocess.check_output(cmd, stderr=subprocess.DEVNULL).decode().strip()
        lines = [line.strip() for line in where_out.splitlines() if line.strip()]
        if lines and os.path.isfile(lines[0]):
            return lines[0]
    except Exception:
        pass
    return None

def is_pid_running(pid):
    """Checks if a given process ID is currently running on the system."""
    if not pid or pid <= 0:
        return False
    if sys.platform == "win32":
        try:
            out = subprocess.check_output(
                ["tasklist", "/FI", f"PID eq {pid}", "/FO", "CSV", "/NH"],
                stderr=subprocess.DEVNULL,
                creationflags=subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0
            ).decode().strip()
            return f'"{pid}"' in out
        except Exception:
            return False
    else:
        try:
            os.kill(pid, 0)
            return True
        except OSError:
            return False

def clean_stale_locks(profile_dir):
    """Removes stale Chrome lock files to prevent Chrome from refusing to start."""
    for lock_name in ["SingletonLock", "SingletonCookie", "SingletonSocket"]:
        lock_path = os.path.join(profile_dir, lock_name)
        if os.path.exists(lock_path):
            try:
                os.remove(lock_path)
            except OSError:
                pass

def terminate_browser_process(profile_dir):
    """
    Terminates ONLY the UniPilot Chrome process previously launched for this specific profile.
    Never touches the student's personal Chrome processes.
    """
    pid_file = os.path.join(profile_dir, PID_FILENAME)
    terminated = False
    if os.path.isfile(pid_file):
        try:
            with open(pid_file, "r") as f:
                pid = int(f.read().strip())
            if is_pid_running(pid):
                if sys.platform == "win32":
                    subprocess.run(
                        ["taskkill", "/F", "/T", "/PID", str(pid)],
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                        creationflags=subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0
                    )
                else:
                    os.kill(pid, 15)
                terminated = True
        except Exception:
            pass
        finally:
            try:
                os.remove(pid_file)
            except OSError:
                pass

    clean_stale_locks(profile_dir)
    return {"success": True, "terminated": terminated}

def is_browser_running(profile_dir):
    """
    Non-destructive check: determines if the UniPilot Chrome process previously
    launched for this profile is currently running.
    Does NOT terminate the process.
    """
    pid_file = os.path.join(profile_dir, PID_FILENAME)
    if not os.path.isfile(pid_file):
        return {"success": True, "running": False}
    try:
        with open(pid_file, "r") as f:
            pid = int(f.read().strip())
        running = is_pid_running(pid)
        return {"success": True, "running": running, "pid": pid if running else None}
    except Exception:
        return {"success": True, "running": False}

def launch_windows_desktop_chrome(chrome_path, profile_dir, entry_url):
    """
    On Windows, when UniPilot backend runs inside a sandbox or non-interactive desktop
    (e.g. WinSta0\\exebox-*), standard subprocess.Popen inherits that hidden desktop,
    making the Chrome window invisible to the student.
    Calling CreateProcessW directly with lpDesktop = 'WinSta0\\Default' guarantees that
    Chrome opens its window on the student's active interactive desktop ('WinSta0\\Default')
    where they can see and interact with it.
    """
    import ctypes
    from ctypes import wintypes

    class STARTUPINFOW(ctypes.Structure):
        _fields_ = [
            ('cb', wintypes.DWORD),
            ('lpReserved', wintypes.LPWSTR),
            ('lpDesktop', wintypes.LPWSTR),
            ('lpTitle', wintypes.LPWSTR),
            ('dwX', wintypes.DWORD),
            ('dwY', wintypes.DWORD),
            ('dwXSize', wintypes.DWORD),
            ('dwYSize', wintypes.DWORD),
            ('dwXCountChars', wintypes.DWORD),
            ('dwYCountChars', wintypes.DWORD),
            ('dwFillAttribute', wintypes.DWORD),
            ('dwFlags', wintypes.DWORD),
            ('wShowWindow', wintypes.WORD),
            ('cbReserved2', wintypes.WORD),
            ('lpReserved2', ctypes.c_char_p),
            ('hStdInput', wintypes.HANDLE),
            ('hStdOutput', wintypes.HANDLE),
            ('hStdError', wintypes.HANDLE),
        ]

    class PROCESS_INFORMATION(ctypes.Structure):
        _fields_ = [
            ('hProcess', wintypes.HANDLE),
            ('hThread', wintypes.HANDLE),
            ('dwProcessId', wintypes.DWORD),
            ('dwThreadId', wintypes.DWORD),
        ]

    si = STARTUPINFOW()
    si.cb = ctypes.sizeof(STARTUPINFOW)
    si.lpDesktop = "WinSta0\\Default"
    si.dwFlags = 0x00000001  # STARTF_USESHOWWINDOW
    si.wShowWindow = 1       # SW_SHOWNORMAL

    pi = PROCESS_INFORMATION()

    cmd = f'"{chrome_path}" --user-data-dir="{profile_dir}" --no-first-run --no-default-browser-check --no-profile-picker --disable-session-crashed-bubble --new-window "{entry_url}"'

    k32 = ctypes.windll.kernel32
    flags = 0x00000008 | 0x00000200  # DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
    success = k32.CreateProcessW(
        None,
        cmd,
        None,
        None,
        False,
        flags,
        None,
        None,
        ctypes.byref(si),
        ctypes.byref(pi)
    )

    if success:
        pid = pi.dwProcessId
        k32.CloseHandle(pi.hProcess)
        k32.CloseHandle(pi.hThread)

        # Allow Chrome a moment to create its top-level window on Default desktop,
        # then activate and bring it to foreground so it pops up in front of any active browser
        try:
            time.sleep(0.6)
            u32 = ctypes.windll.user32
            hDesk = u32.OpenDesktopW('Default', 0, False, 0x01ff)
            if hDesk:
                u32.SetThreadDesktop(hDesk)
                def enum_cb(hwnd, lparam):
                    length = u32.GetWindowTextLengthW(hwnd)
                    if length > 0:
                        buff = ctypes.create_unicode_buffer(length + 1)
                        u32.GetWindowTextW(hwnd, buff, length + 1)
                        title = buff.value
                        if 'Google Chrome' in title or 'Sign in' in title or 'Flow' in title:
                            u32.ShowWindow(hwnd, 1)  # SW_SHOWNORMAL
                            u32.BringWindowToTop(hwnd)
                            u32.SetForegroundWindow(hwnd)
                    return True
                WNDENUMPROC = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
                u32.EnumDesktopWindows(hDesk, WNDENUMPROC(enum_cb), 0)
                u32.CloseDesktop(hDesk)
        except Exception:
            pass

        return pid
    return None

def launch_native_chrome(profile_dir, entry_url=DEFAULT_ENTRY_URL):
    """
    Launches installed Google Chrome natively with the isolated per-user profile.
    No automation flags or CDP pipes are attached.
    """
    chrome_path = find_installed_chrome()
    if not chrome_path:
        return {
            "success": False,
            "error": "CHROME_NOT_FOUND",
            "message": "Google Chrome executable was not found in standard system locations. Please ensure Google Chrome is installed."
        }

    # Ensure profile directory exists
    try:
        os.makedirs(profile_dir, exist_ok=True)
    except Exception as e:
        return {
            "success": False,
            "error": "PROFILE_CREATION_FAILED",
            "message": f"Failed to create profile directory: {str(e)}"
        }

    # If there is already an active UniPilot Chrome running for this profile, terminate it first
    terminate_browser_process(profile_dir)

    # Launch flags:
    # --no-profile-picker: Crucial! Bypasses Chrome 117+ Profile Picker WebUI and opens real window directly.
    # --new-window: Ensures a new window opens on the active desktop.
    args = [
        chrome_path,
        f"--user-data-dir={profile_dir}",
        "--no-first-run",
        "--no-default-browser-check",
        "--no-profile-picker",
        "--disable-session-crashed-bubble",
        "--new-window",
        entry_url
    ]

    try:
        pid = None
        if sys.platform == "win32":
            try:
                pid = launch_windows_desktop_chrome(chrome_path, profile_dir, entry_url)
            except Exception:
                pid = None

        if pid is None:
            startupinfo = None
            creationflags = 0
            if sys.platform == "win32":
                startupinfo = subprocess.STARTUPINFO()
                startupinfo.dwFlags |= subprocess.STARTF_USESHOWWINDOW
                startupinfo.wShowWindow = 1  # SW_SHOWNORMAL
                creationflags = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP

            proc = subprocess.Popen(
                args,
                startupinfo=startupinfo,
                creationflags=creationflags,
                close_fds=True
            )
            pid = proc.pid

        # Brief verification that process didn't crash on immediate startup
        time.sleep(0.8)
        if not is_pid_running(pid):
            return {
                "success": False,
                "error": "PROCESS_EXITED_IMMEDIATELY",
                "message": "Google Chrome process exited immediately upon launch."
            }

        # Save PID for clean targeted termination on cancel/disconnect
        pid_file = os.path.join(profile_dir, PID_FILENAME)
        try:
            with open(pid_file, "w") as f:
                f.write(str(pid))
        except Exception:
            pass

        return {
            "success": True,
            "launched": True,
            "chromePath": chrome_path,
            "profileDir": profile_dir,
            "pid": pid
        }
    except Exception as e:
        return {
            "success": False,
            "error": "LAUNCH_FAILED",
            "message": f"Failed to launch Google Chrome: {str(e)}"
        }

def find_cookies_db(profile_dir):
    """Locates the Chrome Cookies SQLite database inside the isolated profile."""
    candidates = [
        os.path.join(profile_dir, "Default", "Network", "Cookies"),
        os.path.join(profile_dir, "Network", "Cookies"),
        os.path.join(profile_dir, "Default", "Cookies"),
        os.path.join(profile_dir, "Cookies"),
    ]
    for c in candidates:
        if os.path.isfile(c):
            return c
    return None

def extract_account_email_from_preferences(profile_dir):
    """Attempts to extract the signed-in Google email from the profile's Preferences JSON."""
    pref_path = os.path.join(profile_dir, "Default", "Preferences")
    if not os.path.isfile(pref_path):
        return None

    try:
        with open(pref_path, "r", encoding="utf-8", errors="ignore") as f:
            data = json.load(f)

        # 1. Check account_info list in Google Chrome preferences
        account_info = data.get("account_info", [])
        if isinstance(account_info, list) and len(account_info) > 0:
            first = account_info[0]
            if isinstance(first, dict) and "email" in first and "@" in str(first.get("email")):
                return str(first["email"]).strip().lower()

        # 2. Check signin accounts_metadata_dict
        signin = data.get("signin", {})
        if isinstance(signin, dict):
            metadata_dict = signin.get("accounts_metadata_dict", {})
            if isinstance(metadata_dict, dict):
                for k, v in metadata_dict.items():
                    if isinstance(v, dict) and "email" in v and "@" in str(v.get("email")):
                        return str(v["email"]).strip().lower()

        # 3. Check google.services.signin
        services_signin = data.get("google", {}).get("services", {}).get("signin", {})
        if isinstance(services_signin, dict):
            for k, v in services_signin.items():
                if "@" in str(v):
                    return str(v).strip().lower()
    except Exception:
        pass
    return None

def verify_session(profile_dir):
    """
    Reliably verifies whether the isolated profile contains genuine authenticated
    Google session credentials.
    
    Uses two-tier non-invasive verification:
    1. Primary tier: Inspects Chrome's Preferences JSON for verified Google Account state
       (account_info, REFRESH_TOKEN_RECEIVED, gaia_cookie). This avoids Windows SQLite sharing
       violations (ERROR_SHARING_VIOLATION / Error 32) while Chrome is actively running, and
       never exposes raw tokens or cookies.
    2. Secondary tier: Inspects SQLite Cookies database if accessible (e.g. when browser is closed)
       for unexpired core Google session cookies ('SID', '__Secure-3PSID', '__Secure-1PSID').
       
    Strict security constraint: Plaintext cookies and passwords are NEVER queried, read, or logged.
    """
    if not os.path.isdir(profile_dir):
        return {
            "success": True,
            "authenticated": False,
            "reason": "PROFILE_NOT_CREATED",
            "message": "Dedicated profile directory does not exist yet."
        }

    # --- Tier 1: Check Chrome's active Account Preferences ---
    pref_path = os.path.join(profile_dir, "Default", "Preferences")
    if os.path.isfile(pref_path):
        try:
            with open(pref_path, "r", encoding="utf-8", errors="ignore") as f:
                pref_data = json.load(f)

            account_info = pref_data.get("account_info", [])
            signin_data = pref_data.get("google", {}).get("services", {}).get("signin", {})
            gaia_cookie = pref_data.get("gaia_cookie", {})

            if isinstance(account_info, list) and len(account_info) > 0:
                first_account = account_info[0]
                if isinstance(first_account, dict) and first_account.get("email") and "@" in first_account.get("email"):
                    email = first_account["email"].strip().lower()
                    gaia_id = first_account.get("gaia") or first_account.get("account_id")
                    
                    # Verify authentic sign-in completion signals
                    refresh_token = signin_data.get("REFRESH_TOKEN_RECEIVED", {})
                    refresh_val = refresh_token.get("value", "") if isinstance(refresh_token, dict) else str(refresh_token)
                    has_refresh_success = "Successful" in refresh_val
                    has_accounts_metadata = bool(pref_data.get("signin", {}).get("accounts_metadata_dict"))

                    if gaia_id and (has_refresh_success or has_accounts_metadata):
                        return {
                            "success": True,
                            "authenticated": True,
                            "accountEmail": email,
                            "message": "Authentic Google session verified successfully."
                        }
        except Exception:
            pass

    # --- Tier 2: Check SQLite Cookies Database (when accessible) ---
    cookies_path = find_cookies_db(profile_dir)
    if cookies_path and os.path.isfile(cookies_path):
        temp_dir = tempfile.mkdtemp(prefix="unipilot_cookie_check_")
        temp_cookies = os.path.join(temp_dir, "Cookies")
        try:
            shutil.copy2(cookies_path, temp_cookies)
            wal_path = cookies_path + "-wal"
            if os.path.isfile(wal_path):
                shutil.copy2(wal_path, temp_cookies + "-wal")

            conn = sqlite3.connect(f"file:{temp_cookies}?mode=ro", uri=True)
            cur = conn.cursor()

            cur.execute("""
                SELECT name, host_key, expires_utc FROM cookies
                WHERE (host_key LIKE '%google.com' OR host_key LIKE '%flow.google.com')
                AND name IN ('SID', 'HSID', '__Secure-3PSID', '__Secure-1PSID', 'OSID', 'SSID')
            """)
            rows = cur.fetchall()
            conn.close()

            now_webkit_micros = int((time.time() + 11644473600) * 1000000)
            valid_cookies = set()
            expired_cookies = set()

            for name, host_key, expires_utc in rows:
                if expires_utc == 0 or expires_utc > now_webkit_micros:
                    valid_cookies.add(name)
                else:
                    expired_cookies.add(name)

            is_authenticated = (
                "SID" in valid_cookies or
                "__Secure-3PSID" in valid_cookies or
                "__Secure-1PSID" in valid_cookies
            )

            email = extract_account_email_from_preferences(profile_dir)

            if is_authenticated:
                return {
                    "success": True,
                    "authenticated": True,
                    "accountEmail": email,
                    "message": "Authentic Google session verified successfully."
                }
            elif expired_cookies and not valid_cookies:
                return {
                    "success": True,
                    "authenticated": False,
                    "reason": "COOKIES_EXPIRED",
                    "message": "Google session cookies have expired. Please sign in again."
                }
        except Exception:
            # File sharing violation while Chrome is actively writing is expected and non-fatal
            pass
        finally:
            shutil.rmtree(temp_dir, ignore_errors=True)

    # If neither tier found an authenticated account, user is still awaiting login
    return {
        "success": True,
        "authenticated": False,
        "reason": "AWAITING_LOGIN",
        "message": "Google sign-in has not been completed yet. Please sign in in the Chrome window."
    }

def cleanup_profile(profile_dir):
    """Safely terminates browser and removes the dedicated per-user profile directory upon disconnect."""
    terminate_browser_process(profile_dir)

    if not os.path.isdir(profile_dir):
        return {"success": True, "cleaned": False, "message": "Directory does not exist."}

    # Wait briefly for process file locks to release
    time.sleep(0.5)
    try:
        shutil.rmtree(profile_dir, ignore_errors=True)
        return {"success": True, "cleaned": True}
    except Exception as e:
        return {"success": False, "error": "CLEANUP_FAILED", "message": str(e)}

def main():
    parser = argparse.ArgumentParser(description="UniPilot AI Native Chrome Launcher & Verifier")
    parser.add_argument("--action", choices=["launch", "verify", "cleanup", "find-chrome", "terminate", "is-running"], required=True)
    parser.add_argument("--profile-dir", type=str, default=None, help="Path to dedicated profile directory")
    parser.add_argument("--entry-url", type=str, default=DEFAULT_ENTRY_URL, help="URL to navigate to on launch")
    args = parser.parse_args()

    result = {}
    if args.action == "find-chrome":
        chrome_path = find_installed_chrome()
        result = {"success": True, "chromePath": chrome_path, "available": bool(chrome_path)}
    elif args.action == "launch":
        if not args.profile_dir:
            result = {"success": False, "error": "MISSING_PROFILE_DIR", "message": "--profile-dir is required"}
        else:
            result = launch_native_chrome(args.profile_dir, args.entry_url)
    elif args.action == "verify":
        if not args.profile_dir:
            result = {"success": False, "error": "MISSING_PROFILE_DIR", "message": "--profile-dir is required"}
        else:
            result = verify_session(args.profile_dir)
    elif args.action == "is-running":
        if not args.profile_dir:
            result = {"success": False, "error": "MISSING_PROFILE_DIR", "message": "--profile-dir is required"}
        else:
            result = is_browser_running(args.profile_dir)
    elif args.action == "terminate":
        if not args.profile_dir:
            result = {"success": False, "error": "MISSING_PROFILE_DIR", "message": "--profile-dir is required"}
        else:
            result = terminate_browser_process(args.profile_dir)
    elif args.action == "cleanup":
        if not args.profile_dir:
            result = {"success": False, "error": "MISSING_PROFILE_DIR", "message": "--profile-dir is required"}
        else:
            result = cleanup_profile(args.profile_dir)

    print(json.dumps(result))

if __name__ == "__main__":
    main()
