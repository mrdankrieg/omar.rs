// See WALKTHROUGH.md. Use original product captures, before any camera effects.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const source = process.argv[2];
if (!source) throw new Error("Supply the Mission Control capture directory.");
const target = fileURLToPath(
  new URL("../public/landing/mission-control", import.meta.url),
);
const inputs = [];
const filters = [];
const editDuration = 21;
const playbackSpeed = 1.4;
const dissolve = 0.3;

// Work in seconds on a 30 fps timeline. Hold short recordings on their last
// frame, so shortening a wait never requires zooming or replaying a click.
function capture(file, start, length, framing = "null", speed = 1) {
  const i = inputs.length;
  inputs.push([
    "-ss",
    String(start),
    "-t",
    String(length * speed),
    "-i",
    join(source, file),
  ]);
  filters.push(
    `[${i}:v]setpts=(PTS-STARTPTS)/${speed},fps=30,${framing},setsar=1,tpad=stop_mode=clone:stop_duration=${length},trim=duration=${length}[raw${i}]`,
  );
  return `[raw${i}]`;
}

// Hold each trace selection long enough to read.
function still(file, length, framing) {
  const i = inputs.length;
  inputs.push(["-framerate", "30", "-i", join(source, file)]);
  filters.push(
    `[${i}:v]${framing},tpad=stop_mode=clone:stop_duration=${length},trim=duration=${length}[raw${i}]`,
  );
  return `[raw${i}]`;
}

// Keep the camera locked on the same two tasks from start to completion.
// Only the status changes. The dialog and terminal never enter the edit.
const app = "mission-control.webm";
const topology = "crop=1112:500:310:270";
const trace = "crop=2224:1000:620:100";
const shots = [
  [0, capture(app, 0.64, 3.1, "crop=800:360:466:260", 1.24)],
  // Full-frame chat capture with the response streaming below the sent prompt.
  [2.8, capture("reply.mkv", 0, 4.7)],
  [7.2, capture(app, 16.05, 3.3, topology)],
  [10.2, capture(app, 29.6, 2.8, topology)],
  [12.7, capture(app, 45.1, 1.3, topology)],
  [13.7, still("step-0.png", 3.8, trace)],
  // Switch the selected trace row without overlapping the two event titles.
  [17.5 - 1 / 30, still("step-1.png", 3.5 + 1 / 30, trace), 1 / 30],
];
shots.forEach(([offset, clip, transition = dissolve], i) => {
  filters.push(
    `${clip}scale=1440:648:flags=lanczos,setsar=1,format=yuv444p,settb=AVTB[shot${i}]`,
  );
  if (i)
    filters.push(
      `[${i === 1 ? "shot0" : "edit" + (i - 1)}][shot${i}]xfade=transition=fade:duration=${transition}:offset=${offset}[edit${i}]`,
    );
});
// Retime the assembled edit once, keeping all 630 frames and the original cuts.
filters.push(
  `[edit${shots.length - 1}]trim=duration=${editDuration},setpts=(PTS-STARTPTS)/${playbackSpeed},fps=${30 * playbackSpeed},format=yuv420p[out]`,
);
const encode = (...args) =>
  execFileSync(
    "ffmpeg",
    ["-hide_banner", "-loglevel", "error", "-y", ...args],
    { stdio: "inherit" },
  );
encode(
  ...inputs.flat(),
  "-filter_complex",
  filters.join(";"),
  "-map",
  "[out]",
  "-an",
  "-c:v",
  "libx264",
  "-crf",
  "17",
  "-preset",
  "medium",
  "-movflags",
  "+faststart",
  target + ".mp4",
);
encode(
  "-ss",
  String(2.7 / playbackSpeed),
  "-i",
  target + ".mp4",
  "-frames:v",
  "1",
  "-q:v",
  "2",
  target + ".jpg",
);
