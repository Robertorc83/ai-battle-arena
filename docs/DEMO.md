# 90-second demo

**0–15 seconds** · Open Lab. “I asked an on-device model to find the cheapest apartment with a viewing between three and five. It chose a two o’clock appointment and confidently said it met every constraint.”

**15–30 seconds** · Point to Original tools and Prompt change. “I added explicit instructions to check the time before comparing prices. Same mistake. It respected approval and reported the booking accurately, so it earned 40 out of 100.”

**30–45 seconds** · Expand Inspect the time filter. “I changed the tool. The model supplied 15 and 17 as bounds. The MCP server ruled out A. The model still had to reject Barranco and choose between B and D. It picked B at four, saving $100.”

**45–60 seconds** · Switch to Declined and inspect traces. “These are recorded Apple model runs using AI Connect’s MCP client. Each refusal left the calendar empty. The structured answer is correct, but the model got who declined wrong in the explanation. That’s a limitation of the rubric.”

**60–75 seconds** · Choose Offline demo and Start battle. Approve Nova and decline Atlas. “These two lanes are scripted for repeatability. Each has its own calendar. The server binds your decision to one exact slot and a single-use request ID. Different approval paths stay unranked.”

**75–90 seconds** · Click Replay, then show Live. “Replay reads saved events without booking again. The wallet path lets visitors run their own models sequentially. Only distinct model IDs with matching decisions qualify for ranking.”

For a longer walkthrough on a compatible Mac, launch `npm run local`, visit [On device](http://127.0.0.1:4318/?mode=device) and run a fresh inference. Results may vary.
