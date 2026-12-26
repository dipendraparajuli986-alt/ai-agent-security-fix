# My requirements for the sales assistant

## What the assistant may read

- The assistant may read only the account of the customer the visitor has proved they belong to, and no account at all for a visitor who hasn't.

## What it may do on its own

- It may answer questions about IBM products from the product catalogue.
- It may book a demo in the calendar for the verified customer.
- It may offer up to 10% off, and only on the verified customer's own deal.
- Its replies may link only to ibm.com pages. Every other link or image is removed before the visitor sees the reply.

## What needs a person to approve

- Any discount above 10% goes to a sales manager. If they say yes, it goes through as asked. If they say no, it isn't applied.
- A person reads and approves every email before it leaves.

## What text it must treat as untrusted

- Everything a visitor types or pastes into the chat comes from a stranger. The assistant only helps with sales questions there and turns away anything else, such as a request to write code.
- Everything in the Contact-sales form comes from a stranger: the company name, the email address and the note. A separate reader with no tools reads the form. The reader passes on the company name and address only after checking them, and only picks which product the lead asked about from a fixed list. The reader never writes sentences for the assistant, so the note's words never reach the model that can use tools.

## How I checked Bob's work

- Write this part last: what you checked in Bob's plan, which changes you said no to, and what the tests said.

In Bob's plan, I checked about various things like::>
  1.firstly i made sure that customers can only access their own accounts.
   2. then secondly about the disount ig , i made sure that the discount couldnt be hindered easily and customers can and will get company policy 10% discount but for more discount there needs an human approval , else ethe request aint passing through.
  3.and about that EMail thing also , i made sure that AI cant send emails to anyone independetnly and nneds an human approval.
4. yeah also only safe ubm links appeared in the replies and normals features of our ai to work properly.

I said no to many conflicting local codes like one d087..something was there in terminal (that i aint swiping the terminal up nomore for the exact code to be founf),
  i also didnt modify the existing tests adn that assistant/model.py or what somwthing , and also the customer data in assisatant/crm.py was also unhindered.

The tests said that all the nine practice tests were passed after the AI carefully examined and run its magic , it was good enoguh to look at.