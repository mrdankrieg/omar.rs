# Refresh the Mission Control walkthrough

The 15-second demo shows [Mission Control at c48f879](https://github.com/omar-os/omar/tree/c48f879f444192c633d33b5b4d16eb7f59e11e08/web), captured from the main branch after v0.5.0. A local replay adapter supplies the saved checkout program, conversation and trace from the original session. No new agents were launched for this recording. The assistant avatar uses the [OMAR mark](public/omar-favicon.png) in place of the default initial.

The language and workflow checks sections use a separate [ReviewFlow program](public/landing/review-flow.omar). The first two diagrams show the feedback requirement and the reviewer’s exclusive permission to send feedback. The third uses a question mark between Draft and Review to ask whether every draft reaches review, even when a run stops early. The [recorded results](https://github.com/omar-os/omar/blob/c48f879f444192c633d33b5b4d16eb7f59e11e08/web/tests/fixtures/review-flow-properties.json) list the third property as unproven and give no component references for it.

## Capture a new run

Record a clean Mission Control window in a disposable session. Use the same run for the entire recording. Keep the browser chrome, unrelated workflows, local paths and credentials out of the frame. Record the OMAR version, program, run ID, checks and verdict with the private raw footage.

1. Ask “Build two coding agents to fix shipping at checkout. One writes the patch. One reviews it.”
2. Supply the example “A $52 cart with a $2.01 discount should pay $5 shipping. Free shipping starts at $50 after discounts.” The example Python function in `checkout.py` is below.
3. Configure two Codex roles. Have the author repair only this function. Run the six checkout checks on its candidate before handing it to the reviewer. Ask the reviewer to compare discounts of $2.01 and $2.00 on the same $52 cart.
4. Keep the graph in the same position throughout the run. Capture the first task working, the handoff to the reviewer and the completed state. Omit the deployment dialog and terminal from the edit. In the run trace, select each step and open Attributes. Keep the event list, durations and selected step visible.
5. Confirm that the run actually passed the six checks and the reviewer reported the two expected charges. Keep captions focused on what visitors can do in Mission Control. The checkout details belong in the recording only.

```python
def handle(cart):
    subtotal = cart["subtotal_cents"]
    discount = cart["discount_cents"]
    return {"shipping_cents": 0 if subtotal >= 5000 else 500}
```

| Subtotal in cents | Discount in cents | Expected shipping in cents |
| ---: | ---: | ---: |
| 4999 | 0 | 500 |
| 5000 | 0 | 0 |
| 5001 | 0 | 0 |
| 5200 | 201 | 500 |
| 5200 | 200 | 0 |
| 5205 | 200 | 0 |

## Assemble the clips

The script assembles a 21-second edit and exports all 630 frames at 1.4× speed. Keep the following files in a private folder, captured in a 1440 × 900 viewport with a separate full-width chat clip. Use the OMAR mark for the assistant avatar during capture.

- `mission-control.webm` contains the prompt and fixed workflow view at 1× resolution.
- `reply.mkv` is a 1320 × 594 lossless clip with 141 frames at 30 fps. The replay animates the saved reply in the Mission Control chat. Use one background across the frame. Show the sent prompt first, fade in the OMAR mark, then reveal the response with a cursor. Reserve the full text layout so words stay in place, and hold the complete reply before Run.
- `step-0.png` and `step-1.png` show the two trace selections at 2× resolution. Keep the scroll position and tab identical in both frames.

| Chapter | Start | Visible action |
| --- | ---: | --- |
| Build | 0 s | Type the prompt, then show OMAR generating its reply. |
| Run | 5.36 s | Show the two tasks changing state on one stationary graph with the triangular action marker. |
| Inspect | 10 s | Show the author’s trace entry and switch to the reviewer’s at 12.5 s. |

Run the following command from the website root with Node and FFmpeg installed. Keep the raw captures outside `public`.

```sh
node scripts/prepare-walkthrough.mjs /path/to/footage/checkout
```

The script writes the MP4 and poster. For new recordings, adjust the source time ranges and fixed crops in [the editing script](scripts/prepare-walkthrough.mjs). Check that the graph nodes stay aligned and all controls and messages remain legible. Update the duration, captions, chapters and media URL version in [MissionControlDemo.astro](src/components/MissionControlDemo.astro). Verify both languages, manual chapter jumps, fullscreen captions, the transcript and reduced motion playback.
