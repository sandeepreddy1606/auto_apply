# AI Interview: integrity monitoring, research and plan

Written 2 Dec 2026 against the `career_flow` working tree.

**Status (3 Dec 2026): phases 1–5 built.**

Decisions applied:
- strict for every interview
- the typed format also requires the camera and microphone
- no recording
- interviews can't be deleted

Where the code lives:

| Part | Files |
|---|---|
| Event catalogue and scoring | `lib/interviews/integrity.ts` |
| Event log | `lib/interviews/events.ts`, migration 14 |
| Face rules | `lib/interviews/vision-rules.ts` |
| Browser monitor and rules | `components/interviews/integrity/` |
| Report section | `components/interviews/IntegrityPanel.tsx` |
| Tests | `tests/vision-rules.test.ts`, `tests/interview-lifecycle.test.ts` |
| Browser walkthrough | `scripts/interview-e2e.mjs` (uses `scripts/face-video.mjs`) |

Phase 6 (the native desktop agent) is not planned.

---

## A. How it works today (from the code)

| Area | What the code actually does | Where |
|---|---|---|
| Interview room | Full-window call. Top bar: Mic, Camera, Share, Captions, Code, Chat, Hint, Pause, More, End. Captions strip with Done/Skip. Side panel: "On screen" (the problem) and "Chat" (transcript + typing box). Code editor layout for coding. | `components/interviews/VideoRoom.tsx` |
| Typed format | A chat room with **no camera and no microphone at all**. | `components/interviews/ChatRoom.tsx` |
| Video | The camera is **only shown to the candidate**. Nothing is recorded, uploaded or analysed. There is no `MediaRecorder` anywhere. | `VideoRoom.tsx` (camera effect) |
| Audio | The microphone feeds the browser's speech-to-text (`SpeechRecognition`) and a level meter. In Chrome, speech-to-text audio is processed by Google's servers. The mic is switched off while the interviewer talks (to avoid echo). | `useSpeech.ts`, `useDevices.ts` |
| Screen share | Optional, chosen by the candidate (any window/tab/screen). A JPEG snapshot goes to the AI with each answer when the picture changed. Not stored. | `useScreenShare.ts` |
| Device check page | Mic works, speech-to-text works, speaker, camera works, browser, connection, full screen, interviewer ready. **It does not check that a face is visible**, how many screens there are, or anything about other devices. | `Readiness.tsx` |
| Full screen | Required to start. Leaving it shows a blocking overlay and sends `fullscreen_exit`, which only increments a counter. | `app/interviews/[id]/page.tsx`, `store.ts noteFullscreenExit` |
| Integrity data | One number: `integrity.fullscreenExits`, shown in the report. | `lib/interviews/index.ts`, `Report.tsx` |
| Clock | Owned by the server. **Time away is not counted:** rejoining after more than 60 s moves the start time forward. Pause: 2 × up to 5 min with the clock stopped. | `lifecycle.ts clockOnJoin`, `store.ts pauseSession` |
| One tab / one interview | Server lease per tab; one live interview per user. | `store.ts` |
| Keyboard | Only shortcuts for the room (Space, M, R, T). No monitoring. | `VideoRoom.tsx` |
| Clipboard | Nothing. Paste works in the chat box, the code editor and the typed-chat composer; the problem text can be selected and copied. | — |

**The brief assumes a video recording exists. It does not.** Recording is a separate decision (storage, bandwidth, consent); see section D.7.

---

## B. Security gaps

### Confirmed (seen in the code)

1. **Leave, look it up, come back.** Time away from the room is not counted (`clockOnJoin`), and "Leave for now" invites it. A candidate can leave mid-question, research the answer, and rejoin with the clock where they left it.
2. **Pause** stops the clock twice for up to 5 minutes each.
3. **Mute and Camera off** are one click away, and the Typed format has no camera or microphone at all.
4. **Paste is unrestricted** in the chat box, the code editor and the typed composer; the problem text can be copied out.
5. **Switching away without leaving full screen is invisible.** On Windows, Alt+Tab or clicking a window on a second monitor does not exit browser full screen, and the app does not listen for `blur` or `visibilitychange`.
6. **The device check never confirms a person is there:** "camera works" ≠ "one face, visible".
7. **Integrity data is a single client-reported counter.** The browser sends `fullscreen_exit`; a modified browser can simply not send it. There is no event log and no record of what was *not* reported.
8. **The candidate can delete an interview** (and its integrity data) at any time.

### Potential (not detectable from the browser today, and some never)

- A second device (a phone running an AI assistant) out of camera view.
- Another person in the room, off camera, or whispering.
- "Invisible overlay" assistant apps: on Windows these use an OS flag that hides their window from screen capture, so even a full-screen share does not show them.
- Remote desktop or a virtual machine; a second keyboard driven by someone else.
- Browser extensions that read the page and suggest answers.

### Context that matters for how far to go

Today this is a **practice** product: the candidate is interviewing themselves, so cheating mostly hurts only them. Heavy monitoring is justified when a result is **shared or relied on** (sent to a recruiter, a certificate, a leaderboard). Under India's DPDP Act, monitoring must be proportionate to a stated purpose. See the decision in section I.

---

## C. Research findings, per mechanism

Legend for "Browser?": **Yes** = fully doable in a normal web page · **Partial** = some signal, with gaps · **Native** = needs a desktop agent · **No** = not reliably detectable at all.

| Mechanism | Browser? | Permission | How it works | Limits and bypasses | False positives | Recommendation |
|---|---|---|---|---|---|---|
| Full screen enforcement | Yes | User click to enter | Fullscreen API, `fullscreenchange` | Long-press Esc always exits (by design); does not stop Alt+Tab | Browser dialogs, OS notifications | Keep. Add Keyboard Lock for Esc on Chrome/Edge |
| Keyboard Lock (Esc) | Partial | Prompt in Chrome 130+ | `navigator.keyboard.lock(['Escape'])` while full screen | Chrome/Edge only; holding Esc for 2 s still exits | None | Add as an enhancement |
| Tab switch / focus loss | Yes | None | `visibilitychange`, window `blur`/`focus`, `document.hasFocus()` polling | Says *that* focus left, not *where*; a second device is invisible | The screen-share picker, permission prompts, OS pop-ups | Add. Record episodes with durations; ignore blur caused by our own pickers |
| Copy / cut / paste | Yes | None (for events) | `copy`, `cut`, `paste`, `beforeinput` (`insertFromPaste`, `insertFromDrop`), `drop`, `contextmenu` | Cannot see the OS clipboard (and should not: reading it needs a permission and exposes passwords); retyping from another screen is not a paste | Password managers, IME and accessibility tools | Block paste/drop/copy inside the room, record each attempt with size only (never content) |
| Large insert without typing | Partial | None | Compare text growth with trusted key events | OS-level auto-typers produce real key events | Speech dictation tools | Record as a weak signal |
| Keyboard monitoring | Partial | None | `keydown` metadata: key *class* (letter, digit, edit, navigation, modifier combo), never the character | Browser-reserved shortcuts (Ctrl+T/N/W) and OS shortcuts (Alt+Tab, Win) never reach the page | Coding is shortcut-heavy (Ctrl+Z, Ctrl+A in the editor) | Record attempted shortcuts outside the editor plus per-minute counts; no text, no timings per key |
| DevTools detection | No | — | Only hacks (window-size gaps, `debugger` timing) | Trivially defeated; break on docked panels and zoom | High | **Do not build.** Keep the server authoritative instead (it already owns the clock and turns) |
| Multiple monitors | Partial | `screen.isExtended`: none · details: "window-management" prompt | Window Management API; `screenschange` event for changes | Chromium only; mirrored displays look like one; capture cards and TVs are invisible | A docked laptop with its lid closed is fine; a lid open + monitor is a real 2-screen setup | Add. Show "2 screens detected" on the check page; record changes during the interview. Firefox/Safari = "Not accessible" |
| Extra keyboards, mice, USB, Bluetooth | No | — | WebHID/WebUSB/Web Bluetooth only list devices the user picks in a chooser; keyboards and mice are blocked from WebHID | — | — | **Do not show any result.** Label as "Not accessible from a browser" |
| Virtual machine | Partial (weak) | None | WebGL renderer string (SwiftShader, VMware, VirtualBox) | Spoofable; GPU passthrough hides it; Safari returns constants | Machines without GPU drivers, some corporate laptops | Optional weak signal only, never shown as a verdict |
| Remote desktop | No | — | No browser signal | — | — | Native agent only |
| Screen recording or sharing apps, overlays | No | — | Browser cannot list processes | Overlays hide from capture | — | Native agent only (and even then imperfect) |
| Require sharing the entire screen | Partial | Screen-share picker | `getDisplayMedia` with `displaySurface: 'monitor'` (a hint), then verify `track.getSettings().displaySurface === 'monitor'`; sample frames; `ended` event | Only that one monitor; capture-excluded overlays invisible; heavy privacy cost | Notifications and personal content appear | Only in a proctored mode (section I); reuses the existing share code |
| Face present / leaves frame | Yes | Camera | MediaPipe Face Landmarker in the browser, sampled 2–4 fps | Poor light, extreme angles | Leaning to the keyboard, glasses glare | Add, with "no face for > 3 s" episodes |
| Multiple faces | Yes | Camera | Same model, `numFaces: 3` | Second person off camera is invisible | Posters, photos, reflections, TV | Count only faces that persist > 2 s **and move**; never a verdict alone |
| Identity (same person throughout) | Partial | Camera + consent | Face embeddings compared over time (needs a recognition model; MediaPipe does not do recognition) | Twins, lighting | Real, and biometric data is sensitive | Later and opt-in. v1: face *continuity* (one face, never a gap with a swap) |
| Head pose | Yes | Camera | Landmarker's facial transformation matrix → yaw/pitch (our own maths) | Camera position varies | Looking down at the keyboard while coding | Add; suppress "looking down" while the editor is in use |
| Gaze | Partial | Camera | Iris landmarks / eye blendshapes; no calibration, so coarse (left/right/down) | Not accurate enough to say *what* they look at | Thinking, reading notes the round allows | Record only repeated, prolonged patterns over minutes |
| Phone in view | Partial | Camera | Object detector (COCO "cell phone") | Phones below the frame are missed | Low | Later, optional |
| Camera covered / moved / lighting | Yes | Camera | Frame brightness and difference stats | — | Lights switched on/off | Add (cheap, no model) |
| Voice while the candidate is silent | Partial | Mic | Voice activity (energy now, Silero VAD later) + lips closed (mouth blendshapes) at the same time | Whispering, voices off-mic | Background TV, family | Add as "speech without lip movement" episodes |
| Multiple speakers (diarisation) | Partial | Mic + upload | Needs a server model and audio upload | Cost, privacy | Many | Not now |
| Network | Yes | None | `online`/`offline`, plus server heartbeat gaps (already there) | — | Flaky Wi-Fi | Keep; record episodes server-side |
| Another device on the same account | Partial | — | One-tab lease already blocks a second tab | Phone with a different AI app is invisible | — | Keep; rely on camera signals |
| Browser extensions | Partial (weak) | None | Watch for foreign elements injected into the room | Many extensions inject nothing | Grammar and accessibility extensions | Optional weak signal |

Bottom line: **a browser can reliably cover focus, clipboard, keyboard shortcuts, full screen, displays (Chromium), face presence and count, head pose, coarse gaze, voice-without-lips, and connectivity.** It cannot see processes, VMs, remote desktop, USB or Bluetooth devices, or what is on a second device. Those need a native desktop agent, which is a separate product and is not recommended now.

---

## D. Proposed architecture

### D.1 Shape

```
Browser (the room)                                  Server
┌──────────────────────────────────────┐           ┌───────────────────────────────┐
│ Sensors                              │           │ POST /api/interviews/:id/events│
│  focus · clipboard · keyboard        │  batches  │  validate · dedupe · append    │
│  display · network · media tracks    │ ───────▶  │  interview_events (append-only)│
│  vision worker (MediaPipe, 2–4 fps)  │  every    │ Server-side events             │
│  audio (energy VAD + lips)           │  10 s +   │  heartbeat gaps · lease moves  │
│        │                             │  on hide  │  telemetry stopped · rejoins   │
│ Episode builder (start/end, debounce)│           │ Risk scorer (on end + on read) │
│ Live nudges ("We can't see you")     │           │ Integrity report               │
└──────────────────────────────────────┘           └───────────────────────────────┘
```

### D.2 Browser

- `components/interviews/integrity/`: one `useIntegrity(session)` hook that starts each sensor and owns an **episode builder** (an event has a start, an end, a duration; noisy signals are debounced).
- **Vision worker:** `@mediapipe/tasks-vision` Face Landmarker in a Web Worker, fed `ImageBitmap` frames at 3 fps (1 fps when the tab is hidden), 320 px wide. Outputs per frame: face count, yaw/pitch, eye direction, mouth open. Model and WASM served from `/public` (no CDN, works offline).
- **Audio:** start with the existing level meter (energy VAD) correlated with the mouth signal. Silero VAD (`@ricky0123/vad-web`) only if energy proves too noisy.
- **Nothing raw leaves the browser** in phases 1 to 4: no video, no audio, no keystroke content. Only events and numbers.

### D.3 Server

- **New table** `interview_events` (migration 14): `id, session_id, user_id, event_id (unique per session), seq, category, type, severity, source ('browser' | 'server'), started_at, ended_at, duration_ms, confidence, details (JSON, small, no content), received_at`.
- **Route** `POST /api/interviews/:id/events`: requires the tab's lease; checks each event's category and type against a fixed list, clamps times to the interview window, caps batch size and rate, ignores repeats by `event_id`. Append-only: there is no update or delete route.
- **Heartbeat** gains `monitor: { seq, sensors }`. If heartbeats keep arriving but the monitor stops reporting, the server records `session.telemetry_stopped`. That is the defence against a modified browser that suppresses events.
- **Server-side events** (trustworthy): heartbeat gaps, lease takeovers, rejoins, time away, turns sent while focus was lost.

### D.4 Event categories

| Category | Types |
|---|---|
| clipboard | paste_blocked, copy_blocked, cut_blocked, drop_blocked (details: length only) |
| keyboard | shortcut_attempt (class: select_all, copy, paste, find, devtools, navigation), large_insert |
| browser | focus_lost, tab_hidden, fullscreen_exit, extension_injection |
| display | screens_detected, screens_changed, share_stopped, share_not_monitor |
| camera | face_missing, multiple_faces, camera_covered, camera_stopped |
| gaze | looking_away (direction, share of time over a window), head_turned |
| audio | speech_without_lips, mic_stopped |
| network | offline, heartbeat_gap |
| session | left_room, rejoined, telemetry_stopped, permission_revoked |

Severity: info · warning · suspicious · critical. Confidence 0–1 where a model is involved.

### D.5 Risk scoring

- Each event type has a weight and a duration curve (a 2 s glance scores ~0; a 40 s absence scores fully).
- **Per-category cap**, so one noisy sensor (say, gaze) can never push the score past "Medium" by itself.
- **Corroboration:** events from two or more categories within the same 60 s window score ×1.5 (for example, focus lost + looking down + speech without lips).
- **Decay** for repeats of the same harmless event.
- Bands: **Low** < 20 · **Medium** 20–49 · **High** ≥ 50 · **Needs review** whenever a critical event happens (a second face for > 10 s, the camera stopped, telemetry stopped, the share stopped in proctored mode), whatever the score.
- The report says "observations", never "cheating". **No automatic disqualification.**

### D.6 Performance

- Vision at 3 fps on a 320 px frame. Expect a few milliseconds per frame with GPU, tens of milliseconds on CPU; measured on a low-end laptop before shipping, with an automatic drop to 1–2 fps if the room's frame rate suffers.
- Events are batched (≈ 10 s), so a 45-minute interview is a few hundred small rows.
- No server-side video processing, so concurrent interviews cost the server almost nothing.

### D.7 Recording (decision needed)

Recording video means uploading roughly 100–300 MB per 45-minute interview, storing it, and asking for explicit consent. The alternative most AI-practice products use: **no recording**, plus (optionally) a small low-res snapshot attached to critical events. Recommended: no recording; event snapshots only in proctored mode.

---

## E. UI and UX changes

### E.1 Interview room

- **Remove Mic, Camera and Pause** from the top bar. The mic and camera stay on throughout; the self tile keeps a mic-level indicator (a status, not a button). If either device stops (unplugged, permission revoked), a blocking overlay appears ("Your camera stopped. Reconnect it to carry on.") and the event is recorded. Pause is removed from the server API too.
- **Captions → Home** (house icon). Captions stay always on. Home opens a confirmation: "Go to Interviews home? The interview stays open and **the clock keeps running**. Leaving is noted in your report." It does not end the session.
- **Clock rule change:** time away now counts (closes gap 1). "Leave for now" in the End dialog gets the same wording.
- A small **"Monitored"** chip in the top bar opens a short list of what is being checked: transparency, and a deterrent.
- **Live nudges** instead of silent penalties: "We can't see your face", "Only you should be in view", "Stay on this window". Each appears once per episode.
- Problem text: not selectable; copy blocked; paste and drop blocked in the chat box and the code editor (typing, IME and dictation keep working).

### E.2 Typed format

The Typed format has no camera. Either it also requires the camera and mic for monitoring, or it becomes "practice only" with no integrity report. Decision in section I.

### E.3 Device check page

It becomes "Check your setup" with two groups. Every row uses one honest status vocabulary: **Ready · Not detected · Permission required · Not accessible from a browser · Unsupported in this browser**.

- **You and your room:** Camera, **Face (one face, centred, enough light)**, Microphone, Speech to text, Speaker.
- **Your computer:** Browser, Connection, Full screen, **Screens (1 detected / 2 detected / not accessible)**, Keyboard lock (Chrome/Edge), and in proctored mode, Entire screen shared.
- A **notice and consent** block before Start: what is monitored, why, what is sent (events only), what is never captured (keystroke content, clipboard content, audio, video), how long it is kept, and how to delete it. Start stays disabled until it is accepted.

### E.4 Integrity in the report

A new "Integrity" section in the debrief:

- The risk band.
- One horizontal **timeline** across the interview, with a lane per category and markers sized by duration.
- A short event list underneath.

The candidate sees it for their own practice. A recruiter-facing view comes later, only if results are ever shared.

---

## F. Roadmap

| Phase | Work | Depends on | Size |
|---|---|---|---|
| 1. Close the obvious holes | Remove Mic/Camera/Pause; Captions → Home with confirmation; time away counts; block paste/drop/copy in the room; focus/visibility events; Keyboard Lock for Esc; `interview_events` table + events route + server-side events; heartbeat telemetry check; camera/mic-stopped overlay | — | 2–3 days |
| 2. Honest check page | Statuses vocabulary; Screens row (Window Management API); face-present check (first use of the vision model); notice and consent | 1 | 2 days |
| 3. Vision monitoring | Worker + Face Landmarker; face missing / multiple faces / camera covered / head pose / coarse gaze episodes; live nudges | 2 | 3–4 days |
| 4. Audio | Energy VAD + mouth correlation: speech without lips | 3 | 1–2 days |
| 5. Scoring and report | Risk scorer; Integrity section with timeline; deletion rules | 1, 3 | 2 days |
| 6. Proctored mode (optional) | Required entire-screen share with periodic sampled frames; event snapshots; retention jobs; shared-result view | 5 + decisions | 3–5 days |
| Not planned | Native desktop agent (processes, VM, remote desktop, USB) | — | separate product |

---

## G. Testing

- **Clipboard:** Playwright pastes into the chat box, the code editor and the typed composer: content is blocked, an event is recorded with the length and no content; IME composition and dictation still insert text.
- **Keyboard:** scripted shortcuts produce the right classes; no event ever contains a character; editor shortcuts (Ctrl+Z, Tab) are not flagged while editing code.
- **Permissions:** deny camera, deny mic, revoke mid-interview (stop the track): the right overlay and events appear.
- **Displays:** Chromium with the Window Management API mocked for 1 → 2 screens; `screenschange` produces `screens_changed`; Firefox shows "Not accessible".
- **Vision:** a recorded test set of short clips (one face, no face, two faces, a poster, looking down at the keyboard, turned away, dark room), fed to the worker through Chrome's fake camera (`--use-file-for-fake-video-capture`). Target per-clip results are stated in section H.
- **Audio:** WAV fixtures (silence, own speech, a second voice while lips are closed, TV noise) through `--use-file-for-fake-audio-capture`.
- **False positives:** a full 45-minute honest run, scripted, must end "Low".
- **Tampering:** block the events route in the browser mid-interview; the server must record `telemetry_stopped`. Duplicate and out-of-window events are rejected.
- **Performance:** CPU and frame rate on a low-end laptop profile, with the vision worker on and off.
- **Privacy:** schema test that event details never contain text fields; deletion removes events; another user cannot read them.

---

## H. Acceptance criteria

- No visible control can mute the mic, turn off the camera or pause. Home never ends the interview, and time away counts.
- Every paste, drop, copy and cut in the room is blocked and logged with length only. A test proves no event stores typed or pasted content.
- Focus loss longer than 1 s is recorded with an accurate duration (± 0.5 s). The screen-share picker and our own dialogs are not counted.
- Screens: correct on Chromium for 1 and 2 screens, and changes are recorded within 2 s. Other browsers show "Not accessible", never a guess.
- Face missing for > 3 s is detected in ≥ 95 % of the "no face" clips with no flags on the one-face clips; a still poster is not counted as a second person.
- "Looking down" is not flagged while the candidate is typing in the code editor.
- An honest scripted 45-minute session scores Low. A scripted session with three corroborated issues reaches Needs review.
- Events are append-only, deduplicated, tied to the right interview and user, and invisible to other users.
- With monitoring on, the room keeps ≥ 24 fps and the vision worker stays under 25 % of one CPU core on the reference laptop.
- The consent notice is shown and accepted before monitoring starts; the integrity data can be deleted with the interview (practice mode).

---

## I. Decisions needed before building

1. **Strict for every interview, or a separate "Proctored" mode?** Recommended: phases 1 to 5 apply to every face-to-face interview; heavier measures (entire-screen share, snapshots) only in a proctored mode used when a result will be shared.
2. **Typed format:** require the camera and mic too, or label it "practice only, not monitored"?
3. **Recording:** none (recommended), event snapshots only, or full recording?
4. **Retention:** how long integrity events are kept (suggested: as long as the interview; for proctored results, 90 days).
5. **Deleting interviews:** keep it for practice; block deletion of a proctored result once it has been shared?

---

## Sources

- Window Management API: [W3C spec](https://www.w3.org/TR/window-management/) · [Chrome guide](https://developer.chrome.com/docs/capabilities/web-apis/window-management)
- Face Landmarker: [MediaPipe guide](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker) · [Web guide](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js)
- Screen capture surface: [MDN displaySurface constraint](https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints/displaySurface) · [MDN displaySurface setting](https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackSettings/displaySurface)
- Keyboard Lock: [Chrome docs](https://developer.chrome.com/docs/capabilities/web-apis/keyboard-lock)
- Devices: [MDN HID.getDevices](https://developer.mozilla.org/en-US/docs/Web/API/HID/getDevices) · [WebHID guide](https://developer.chrome.com/articles/hid)
- VM signals: [MDN WEBGL_debug_renderer_info](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_debug_renderer_info) · [VM detection in the browser](https://sec.today/pulses/dedee4b4-a5b9-4f9f-9c0b-2417cc80bedd/)
- Clipboard: [MDN Clipboard API](https://developer.mozilla.org/en-us/docs/web/api/clipboard_api) · [web.dev async clipboard](https://web.dev/articles/async-clipboard)
- Voice activity: [ricky0123/vad](https://github.com/ricky0123/vad)
- DPDP Rules 2025: [PIB document](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf) · [Hogan Lovells summary](https://www.hoganlovells.com/en/publications/indias-digital-personal-data-protection-act-2023-brought-into-force-) · [India Briefing](https://www.india-briefing.com/news/dpdp-rules-2025-india-data-protection-law-compliance-40769.html)
