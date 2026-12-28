# Interview notes

**What is it?** A page for learning HTML, CSS and JavaScript. You write, you see the page live, and a coach gives one tip
at a time in plain words.

**Why one tip at a time?** A list of twelve problems makes a beginner close the tab. One tip with a button that goes to
the line is something they can do now. The order is fixed: what stops the page, what isn't safe, what leaves somebody
out, what could be nicer.

**Why not use an existing checker?** They are written for people who already know the words. I wanted every message to say
what to do and why, and that meant deciding what counts as a problem. It also keeps the project free of packages.

**How do you avoid false alarms?** A wrong tip costs more trust than a missed one. I ran the coaches over more than a
thousand real files and fixed the false alarms I found, such as a `box-shadow` that starts with two zeros. When the coach can't
tell, it stays quiet.

**How is running a learner's code safe?** It runs in a sandboxed frame without `allow-same-origin`, so it has no access to
the lab's page or storage. The page only listens to messages from that one frame, and shows them as text, never as HTML.

**What about a loop that never ends?** In some browsers the frame shares a thread with the lab, so one bad loop could
freeze everything. Before the code runs, a small check is added inside the head of each `while` and `for`. No lines
move, so error messages still point to the right place. A loop hidden inside a template string isn't covered.

**What went wrong on the way?** Safari hid every error from the learner's script and only said "Script error." Giving
the script an address of its own fixed that, and made the line numbers exact. Safari also doesn't focus a button when
you click it, which broke my first "are you sure?" button. Testing in two browsers found both.

**How does it know somebody learned something?** The tip has to go away while the thing it was about is still there.
Deleting the picture isn't the same as describing it. Three fixes and the lesson counts as known. That is a rule of
thumb, not proof of learning.

**What next?** Watch real beginners use it. The words in the tips are my best guess until then.
