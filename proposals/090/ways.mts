process.argv[3]='x'; const {guest,show,rec}=await import('../089/first.mts');
const S=`Flight to Denver on January 8 at 6:40 am
Flight on January 8 at 6:40 am
Dinner on January 8 at 6:40 pm
Flight to Denver on Friday at 7 am
Train to Boston tomorrow at 7 am
Dinner on January 8 at 7 pm
Dinner January 8 at 7 pm
Dentist on January 8 at 2 pm
Meeting with Ravi tomorrow at 2 pm
Meeting with Ravi tomorrow from 2 to 3 pm
Meeting with Ravi tomorrow at 2 for an hour
I have a meeting with Ravi tomorrow at 2 pm
I have a dentist appointment tomorrow at 2 pm
I've got a call with Ravi tomorrow at 2 pm
We have dinner at Sam's on Friday at 7 pm
My flight is on Friday at 7 am
My interview is tomorrow at 11 am
The electrician is coming tomorrow at 9 am
The plumber comes Thursday at 10 am
There's a school play on Thursday at 6 pm
Sam is visiting on Saturday at 5 pm
Haircut 4pm tomorrow
Tomorrow at 4 pm haircut
Tomorrow at 4 pm I have a haircut
Concert Friday 8 pm at Madison Square Garden
Appointment with Dr. Lee January 12 at 9:15 am
Drop off the car on Wednesday at 8 am
Pick up my mom from the airport on Friday at 9 pm
Doctor's appointment for Maya on Monday at 3 pm
Zoom with the Acme team Wednesday 2pm
Yoga class tonight at 7
Book club on Thursday at 7:30 pm
I need to be at the airport on Friday at 5 am
Don't forget the parent meeting on Thursday at 6 pm
Put lunch with Ana on Friday at noon on my calendar
Add dentist tomorrow at 3 pm
Schedule a call with Ravi for Thursday at 11 am
Date night Saturday 7:30 pm`.split('\n'); let n=0;
for(const s of S){ const g=guest(); const t=await g.say(s); const ok=t.state!=='kept'; n+=+ok; console.log(`${ok?'ok  ':'NOTE'} ${s}  ->  ${ok?show(t).slice(0,150):''}`); g.e.stop(); }
console.log(n,'of',S.length); process.exit(0);
