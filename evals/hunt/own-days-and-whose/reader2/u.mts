import {go,at,page,cal,ist} from './c.mts';
await go('next meeting',null,['+Call with the bank on Thursday at 3 pm','+Meeting with Rohan every Tuesday at 4 pm','What is my next meeting?','When is my next appointment?',"What's next?"]);
await go('next meeting 2',null,['+Call with the bank tomorrow at 3 pm','What is my next meeting?']);
await go('running past midnight',null,['+Party on Friday at 11:30 pm',at('2027-01-02T00:10'),'Am I free now?','What do I have now?','What do I have today?']);
await go('free now, soon',null,['+Dentist today at 9:45 am','Am I free now?','Am I free at 9 today?','Am I free at 10 today?']);
await go('due after midnight',null,['+Submit the tax form by Thursday','+Standup every weekday at 9:30 am',at('2026-12-31T00:20'),'What is due today?','What do I have today?','What do I have this morning?','What date is it today?']);
process.exit(0)
