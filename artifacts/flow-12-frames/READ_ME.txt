FLOW START / END FRAME PAIRS
01 Celebration: 01-start-celebration.png -> 01-end-empty-box.png
02 Packing: 02-start-filled-box.png -> 02-end-packed.png
03 Pickup: 03-start-pickup.png -> 03-end-van-crate.png
04 NGO: 04-start-van.png -> 04-end-ngo-counter.png
05 Recipient: 05-start-handover.png -> 05-end-received.png
06 Donor: 06-start-phone-dark.png -> 06-end-donor-smile.png

03-start is intentionally the same image as 02-end. 04-start is intentionally the same as 03-end. This gives two clean shared edit points: 12 labelled frame files, 10 unique images.

Use each pair with the corresponding clip prompt. For packing, the sleeve is beside the open box; request closing the lid then fitting the sleeve. For pickup, begin at the counter and carry the box into the van. For NGO, begin with the box inside the van and carry it to the courtyard counter; do not show travel between locations. Location changes can be edited between clips.

Blank white labels are intentional: QR and readable notification will be added separately. These are AI-generated illustrative campaign frames; minor packaging/character differences may remain. Use the closed-box reference (02-end-packed.png) as the canonical packaging reference if Flow offers additional visual references. Phone screen should face the man and remain unreadable to the camera. No generated on-screen notification text.

CONTINUITY CHECK: Clip 05 end changes the volunteer's identity. For a consistent video, use 05-start-handover.png as the sole input frame and describe the woman receiving the box and smiling. Clip 06 has differences in room props and phone scale between frames; use 06-start-phone-dark.png alone if the model morphs the background. These pairs are visual references, not continuity-perfect matched footage.
