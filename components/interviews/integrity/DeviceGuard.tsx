'use client'

import { CameraIcon, MicIcon } from '@/components/Icons'

/** The interview waits while the camera or microphone is off (useRequiredDevices). */
export default function DeviceGuard({ device, why, onRetry }: { device: 'camera' | 'microphone'; why?: string | null; onRetry: () => void }) {
  return (
    <div className="iv-guard" role="alertdialog" aria-modal="true" aria-labelledby="device-h">
      <div className="iv-guard-card">
        {device === 'camera' ? <CameraIcon /> : <MicIcon />}
        <h2 id="device-h">Your {device} is needed</h2>
        <p>
          {why ?? (device === 'camera' ? 'Your camera stopped.' : 'Your microphone stopped or is blocked.')} The interview can’t continue without
          it, and the clock keeps running. Check it’s connected and allowed for this site, then try again. This is recorded in your report.
        </p>
        <button className="btn primary" onClick={onRetry}>Turn it back on</button>
      </div>
    </div>
  )
}
