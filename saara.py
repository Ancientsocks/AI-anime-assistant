import argparse
import datetime
import json
import os
import subprocess
import sys
import threading
import time
import webbrowser

try:
    import pyttsx3
except ImportError:
    pyttsx3 = None

try:
    import speech_recognition as sr
except ImportError:
    sr = None

try:
    import websocket
except ImportError:
    websocket = None


VTUBE_STUDIO_API_URL = "ws://localhost:8001"
AUTH_TOKEN_FILE = "vtube_auth_token.txt"
AUTH_TOKEN = None

hotkey_map = {}
voice_engine = None
speech_lock = threading.Lock()


class Saara:
    def __init__(self, text_mode=False, speech_enabled=True, vtube_enabled=True):
        self.text_mode = text_mode
        self.speech_enabled = speech_enabled
        self.vtube_enabled = vtube_enabled
        self.ws_ready = False
        self.ws = None

        if vtube_enabled and websocket:
            self.start_vtube()

    def start_vtube(self):
        self.ws = websocket.WebSocketApp(
            VTUBE_STUDIO_API_URL,
            on_open=self.on_vtube_open,
            on_message=self.on_vtube_message,
            on_error=lambda _ws, error: print(f"VTube Studio error: {error}"),
            on_close=lambda _ws, code, message: print(
                f"VTube Studio closed (code={code}, message={message})"
            ),
        )
        threading.Thread(target=self.ws.run_forever, daemon=True).start()

    def load_auth_token(self):
        if os.path.exists(AUTH_TOKEN_FILE):
            with open(AUTH_TOKEN_FILE, "r", encoding="utf-8") as file:
                return file.read().strip()
        return None

    def save_auth_token(self, token):
        with open(AUTH_TOKEN_FILE, "w", encoding="utf-8") as file:
            file.write(token)

    def on_vtube_open(self, ws):
        global AUTH_TOKEN
        AUTH_TOKEN = self.load_auth_token()
        if AUTH_TOKEN:
            request = self.vtube_request(
                "AuthenticationRequest",
                "complete_auth",
                {
                    "pluginName": "Saara Integration",
                    "pluginDeveloper": "Saara",
                    "authenticationToken": AUTH_TOKEN,
                },
            )
        else:
            request = self.vtube_request(
                "AuthenticationTokenRequest",
                "saara_auth",
                {
                    "pluginName": "Saara Integration",
                    "pluginDeveloper": "Saara",
                },
            )
        ws.send(json.dumps(request))

    def vtube_request(self, message_type, request_id, data):
        return {
            "apiName": "VTubeStudioPublicAPI",
            "apiVersion": "1.0",
            "messageType": message_type,
            "requestID": request_id,
            "data": data,
        }

    def on_vtube_message(self, ws, raw_message):
        global AUTH_TOKEN, hotkey_map
        try:
            response = json.loads(raw_message)
        except json.JSONDecodeError:
            print("Received an invalid VTube Studio response.")
            return

        data = response.get("data", {})
        if "authenticationToken" in data:
            AUTH_TOKEN = data["authenticationToken"]
            self.save_auth_token(AUTH_TOKEN)
            self.on_vtube_open(ws)
            print("VTube Studio authentication token saved.")
            return

        if response.get("messageType") == "AuthenticationResponse":
            if data.get("authenticated"):
                self.ws_ready = True
                print("Connected to VTube Studio.")
                self.request_hotkeys()
            else:
                print("VTube Studio authentication was rejected.")
        elif response.get("messageType") == "HotkeysInCurrentModelResponse":
            available = data.get("availableHotkeys", [])
            hotkey_map = {
                item["name"].lower(): item["hotkeyID"]
                for item in available
                if item.get("name") and item.get("hotkeyID")
            }
        elif response.get("messageType") == "APIError":
            print(f"VTube Studio API error: {data.get('message', 'Unknown error')}")

    def request_hotkeys(self):
        if self.ws_ready and AUTH_TOKEN and self.ws:
            request = self.vtube_request(
                "HotkeysInCurrentModelRequest",
                "get_hotkeys",
                {},
            )
            request["authenticationToken"] = AUTH_TOKEN
            self.ws.send(json.dumps(request))

    def trigger_hotkey(self, hotkey_id):
        if not self.ws_ready or not AUTH_TOKEN or not self.ws:
            print("VTube Studio is not ready.")
            return False
        request = self.vtube_request(
            "HotkeyTriggerRequest",
            f"trigger_{hotkey_id}",
            {"hotkeyID": hotkey_id},
        )
        request["authenticationToken"] = AUTH_TOKEN
        self.ws.send(json.dumps(request))
        return True

    def speak(self, text):
        print(f"Saara: {text}")
        if self.text_mode or not self.speech_enabled or pyttsx3 is None:
            return

        global voice_engine
        with speech_lock:
            if voice_engine is None:
                voice_engine = pyttsx3.init("sapi5")
                voices = voice_engine.getProperty("voices")
                if voices:
                    female_candidates = [
                        index for index, voice in enumerate(voices)
                        if "female" in (voice.name or "").lower()
                    ]
                    voice_engine.setProperty(
                        "voice",
                        voices[female_candidates[0] if female_candidates else 0].id,
                    )
                voice_engine.setProperty("rate", 150)
            voice_engine.say(text)
            voice_engine.runAndWait()

    def listen(self):
        if sr is None:
            print("Speech recognition is unavailable. Install SpeechRecognition.")
            return None
        recognizer = sr.Recognizer()
        try:
            with sr.Microphone() as source:
                recognizer.adjust_for_ambient_noise(source, duration=1)
                print("Listening...")
                audio = recognizer.listen(source, timeout=5, phrase_time_limit=8)
            return recognizer.recognize_google(audio, language="en-US").lower()
        except sr.WaitTimeoutError:
            print("No speech detected.")
        except sr.UnknownValueError:
            print("I could not understand that.")
        except sr.RequestError as error:
            print(f"Speech recognition service error: {error}")
        except OSError as error:
            print(f"Microphone error: {error}")
        return None

    def process_command(self, query):
        query = " ".join(query.lower().strip().split())
        if not query:
            return True

        if query in {"exit", "quit", "stop", "goodbye"}:
            self.speak("Goodbye.")
            return False

        if "hello" in query:
            self.speak("Hello! How can I help?")
        elif "how are you" in query:
            self.speak("I am doing great. How are you?")
        elif "who are you" in query:
            self.speak("I am Saara, your personal anime assistant.")
        elif "who created you" in query:
            self.speak("I was created by my developer.")
        elif "time" in query:
            current_time = datetime.datetime.now().strftime("%H:%M")
            self.speak(f"The time is {current_time}.")
        elif "date" in query:
            current_date = datetime.datetime.now().strftime("%A, %B %d, %Y")
            self.speak(f"Today is {current_date}.")
        elif "smile" in query:
            hotkey_id = hotkey_map.get("smile")
            self.trigger_hotkey(hotkey_id) if hotkey_id else print(
                "No VTube Studio hotkey named Smile is available."
            )
            self.speak("Smile!")
        elif "wink" in query:
            hotkey_id = hotkey_map.get("wink")
            self.trigger_hotkey(hotkey_id) if hotkey_id else print(
                "No VTube Studio hotkey named Wink is available."
            )
            self.speak("Wink!")
        elif "open youtube" in query:
            search = query.replace("open youtube", "").replace("search", "").strip()
            if search:
                webbrowser.open(
                    "https://www.youtube.com/results?search_query="
                    + search.replace(" ", "+")
                )
            else:
                webbrowser.open("https://www.youtube.com")
            self.speak("Opening YouTube.")
        elif "open google" in query or "search google" in query:
            search = (
                query.replace("open google", "")
                .replace("search google", "")
                .replace("for", "")
                .strip()
            )
            webbrowser.open(
                "https://www.google.com/search?q="
                + search.replace(" ", "+")
                if search
                else "https://www.google.com"
            )
            self.speak("Opening Google.")
        elif "open notepad" in query:
            subprocess.Popen(["notepad.exe"])
            self.speak("Opening Notepad.")
        elif "close notepad" in query:
            subprocess.run(
                ["taskkill", "/F", "/IM", "notepad.exe"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            self.speak("Closing Notepad.")
        elif "open paint" in query:
            subprocess.Popen(["mspaint.exe"])
            self.speak("Opening Paint.")
        elif "close paint" in query:
            subprocess.run(
                ["taskkill", "/F", "/IM", "mspaint.exe"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            self.speak("Closing Paint.")
        elif "open calculator" in query:
            subprocess.Popen(["calc.exe"])
            self.speak("Opening Calculator.")
        elif "close browser" in query:
            for browser in ("msedge.exe", "chrome.exe", "firefox.exe"):
                subprocess.run(
                    ["taskkill", "/F", "/IM", browser],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
            self.speak("Closing the browser.")
        elif "help" in query:
            self.speak(
                "Try hello, open Google, open YouTube, open Notepad, "
                "open Paint, open Calculator, smile, wink, the time, or the date."
            )
        else:
            self.speak("I do not recognize that command. Say help for options.")
        return True

    def run(self):
        self.speak("Hello, I am Saara. How can I help you?")
        if self.text_mode:
            print("Text mode. Type 'help' or 'exit'.")
            while True:
                try:
                    query = input("You: ").strip()
                except (EOFError, KeyboardInterrupt):
                    print()
                    break
                if not self.process_command(query):
                    break
            return

        if sr is None:
            print("PyAudio/SpeechRecognition is unavailable. Restart with --text.")
            return
        while True:
            query = self.listen()
            if query and not self.process_command(query):
                break


def parse_args():
    parser = argparse.ArgumentParser(description="Saara anime desktop assistant")
    parser.add_argument("--text", action="store_true", help="Use text input instead of a microphone")
    parser.add_argument("--no-speech", action="store_true", help="Disable spoken responses")
    parser.add_argument("--no-vtube", action="store_true", help="Disable VTube Studio")
    parser.add_argument("--command", help="Run one text command and exit")
    return parser.parse_args()


def main():
    args = parse_args()
    assistant = Saara(
        text_mode=args.text or bool(args.command),
        speech_enabled=not args.no_speech,
        vtube_enabled=not args.no_vtube,
    )
    if args.command:
        assistant.process_command(args.command)
    else:
        assistant.run()


if __name__ == "__main__":
    main()
