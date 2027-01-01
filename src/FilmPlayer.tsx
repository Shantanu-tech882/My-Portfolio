import { tr } from './language/runtime'
import { useEffect, useRef, useState } from 'react'
import { Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react'

type Movie = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void
  webkitDisplayingFullscreen?: boolean
}
const clock = (t: number) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')

type FilmProps = { src: string; label: string; height: 1350 | 1920; poster?: string }
export function FilmPlayer({ src, label, height, poster }: FilmProps) {
  const player = useRef<HTMLDivElement>(null)
  const video = useRef<Movie>(null)
  const wantsPlay = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const [duration, setDuration] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [failed, setFailed] = useState(false)
  const [native, setNative] = useState(false)

  useEffect(() => {
    const element = video.current!
    // Metadata can arrive before hydration on a direct visit.
    if (Number.isFinite(element.duration)) setDuration(element.duration)
    if (element.error) setFailed(true)
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    wantsPlay.current = !motion.matches
    const sync = () => {
      const inView =
        visible || document.fullscreenElement === player.current || element.webkitDisplayingFullscreen
      if (!wantsPlay.current || document.hidden || !inView) element.pause()
      else if (element.paused)
        void element.play().catch(() => {
          /* A manual play button stays available. */
        })
    }
    const onMotion = () => {
      if (motion.matches) {
        wantsPlay.current = false
        sync()
      }
    }
    const onFull = () => {
      setExpanded(document.fullscreenElement === player.current)
      sync()
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.12
        sync()
      },
      { threshold: [0, 0.12] },
    )
    observer.observe(element)
    document.addEventListener('visibilitychange', sync)
    document.addEventListener('fullscreenchange', onFull)
    motion.addEventListener('change', onMotion)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', onMotion)
      document.removeEventListener('fullscreenchange', onFull)
      document.removeEventListener('visibilitychange', sync)
      element.pause()
    }
  }, [])

  function toggle() {
    const element = video.current!
    wantsPlay.current = element.paused
    if (element.paused) void element.play().catch(() => setPlaying(false))
    else element.pause()
  }
  async function fullscreen() {
    const element = video.current!
    try {
      if (document.fullscreenElement) return await document.exitFullscreen()
      if (document.fullscreenEnabled && player.current?.requestFullscreen)
        return await player.current.requestFullscreen()
      if (element.webkitEnterFullscreen) return element.webkitEnterFullscreen()
    } catch {
      /* Some in-app browsers only allow native video controls. */
    }
    setNative(true)
  }
  return (
    <div className="film-shell">
      <div className="film" ref={player} role="group" aria-label={label + ' ' + tr('product video')}>
        <video
          src={src}
          poster={poster}
          ref={video}
          width="1080"
          height={height}
          style={{ aspectRatio: '1080 / ' + height }}
          playsInline
          muted={muted}
          loop
          preload="metadata"
          controls={native}
          aria-label={label + ' ' + tr('Walkthrough')}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
          onClick={native ? undefined : toggle}
        />
        {failed ? (
          <a className="film-error" href={src}>
            {tr('Open the video file ↗')}
          </a>
        ) : (
          !native && (
            <div className="film-controls">
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? tr('Pause video') : tr('Play video')}
              >
                {playing ? <Pause /> : <Play />}
              </button>
              <span>
                {clock(elapsed)} / {clock(duration)}
              </span>
              <input
                type="range"
                aria-label={tr('Video position')}
                min={0}
                max={duration || 1}
                step="0.1"
                value={elapsed}
                aria-valuetext={clock(elapsed) + ' of ' + clock(duration)}
                onChange={(e) => {
                  const time = e.target.valueAsNumber
                  video.current!.currentTime = time
                  setElapsed(time)
                }}
              />
              <button
                type="button"
                onClick={() => {
                  video.current!.muted = !video.current!.muted
                }}
                aria-label={muted ? tr('Unmute video') : tr('Mute video')}
              >
                {muted ? <VolumeX /> : <Volume2 />}
              </button>
              <button
                type="button"
                onClick={fullscreen}
                aria-label={expanded ? tr('Exit fullscreen') : tr('Enter fullscreen')}
              >
                {expanded ? <Minimize /> : <Maximize />}
              </button>
            </div>
          )
        )}
      </div>
    </div>
  )
}
