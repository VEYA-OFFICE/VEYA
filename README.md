# VEYA

Office tools for people who run short-term rentals.

Inspections, turnovers, work orders, guest welcome guides, receipts, invoices, owner statements. It's the paperwork side of managing rental units, in one place that works on a laptop in the office or a phone in the middle of a turnover.

It's live at **[veya.ca](https://veya.ca)**. Sign in with Google and start using it.

## Where your data goes

This is the part we care about most, and it's the main reason the code is public.

- **VEYA doesn't have servers that hold your work.** Everything you make is saved in your browser first. Once you connect Google Drive, it's also saved to a "VEYA" folder in your own Drive.
- **VEYA can only see the Drive files it made, or the ones you pick for it.** It uses Google's `drive.file` permission, so the rest of your Drive is off limits.
- **Sign-in goes through Google and Auth0.** VEYA never sees your password.
- **No ads, no analytics, no tracking cookies.**

You don't have to take our word for any of that. Read the code.

## What's in it

**Checklists**
- **My Work:** a phone-first page for each person. Your turnovers, your jobs, your receipts for today.
- **Inspection:** walk a unit, take photos, print the report.
- **Deficiency:** log what needs fixing and how urgent it is.
- **Ready to List:** sign off that a unit is ready to go live.
- **Unit Onboarding:** get a new unit guest-ready, room by room.
- **Photography:** capture and sort listing photos.
- **Shopping List:** tick off what a unit needs restocked.
- **Checklist Creator:** build your own fillable checklists.

**Guests & operations**
- **Unit Profiles:** access codes, Wi-Fi, parking and owner details for every unit.
- **Turnover Board:** who's checking out, who's cleaning, who's checking in.
- **Work Orders:** track a repair from reported to checked.
- **Welcome Guide:** a printed sheet with the Wi-Fi, house rules and door codes.
- **Unit Guide Creator:** a longer guest guide, laid out block by block.
- **Message Templates:** guest replies that fill in the unit details for you.
- **Damage & Incident:** photos and costs for a guest-damage claim.
- **Compliance & Renewals:** which licences and insurance policies expire next.
- **SOP Builder:** step-by-step procedures, ready to print.

**Finance**
- **Costs:** receipts and contractor bills, approved and paid.
- **Reimbursement:** claim back what you spent.
- **Invoices & Quotes:** bill clients and see what's still unpaid.
- **Statement Creator:** show an owner what came in and what they're owed.
- **Rate & Payout:** work out the guest price and the owner's payout.

**Print & planning**
- **Project Manager:** tasks, notes and logs for longer jobs.
- **Business Card Creator:** design and print business cards.

Anything you print can carry your company's logo and colours.

## Working as a team

You can use VEYA on your own, or set it up as a company. A company has three roles:

- **Admin:** runs the company, invites people, sees everything.
- **Manager:** runs the day-to-day: units, staff, and approving work and costs.
- **Staff:** cleaners, handypeople and inspectors. They work on the units they're given and mostly live in My Work.

The company's files sit in the admin's Google Drive and get shared with the people they invite, the same way any Drive folder is shared. There's still no VEYA server in the middle.

## Issues and ideas

If something's broken or you think a tool is missing something, open an issue. Real examples help a lot: "the statement total is off when an owner has two units" tells us far more than "statements are wrong".
