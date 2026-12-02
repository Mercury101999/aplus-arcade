# Conference-room AV troubleshooting

## No Signal, in order
1. Check that the TV is powered on and set to the correct input or source.
2. Reseat or swap the cable for a known-good one.
3. Press **Win+P** and pick Duplicate or Extend.
4. Bypass the adapter or switcher with a direct cable to the display.
5. Confirm the USB-C port supports video (a DP or lightning-bolt symbol).
6. Set the sound output to the display or room device, and pick the right speaker in Teams or Zoom.
7. Escalate to AV or facilities if the room hardware has failed.

## Key terms
- **HDCP**: copy protection. Any link that lacks it can blank protected video.
- **EDID**: the display's list of supported resolutions, sent to the source. Bad adapters or switchers can corrupt it.
- **USB-C video**: works only with DisplayPort Alt Mode or Thunderbolt.

## Audio
- HDMI carries audio, but Windows may keep using the laptop speakers until you change the output device.
- Teams and Zoom have their own speaker and microphone selections.
- Echo usually means several devices in one room joined the same call, or laptop speakers sit near the room microphone.

## Cable length
- Passive HDMI is about 50 ft or less in practice at high resolutions. Use active or fiber HDMI, or HDBaseT, for longer runs.
