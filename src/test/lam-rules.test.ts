import { describe, expect, it } from 'vitest';
import { authorizedPath, canRun, initialAutomations, initialExecutions, redact, requiresSettingsConfirmation, validProgramPath, inCategory, automationCategory, advanceProgram, latestExecutions, type ProgramStep } from '@/lib/lam-model';
import { nextSchedule, validateCron, scheduleWeekDays } from '@/lib/lam-scheduling';
describe('LAM execution and security rules',()=>{
 const task=initialAutomations[0]!;
 it('blocks scheduled execution for inactive automation',()=>{expect(canRun({...task,active:false},[],true)).toBe(false);});
 it('does not cancel an existing execution when automation is disabled',()=>{const executions=initialExecutions.map(e=>({...e}));canRun({...task,active:false},executions,true);expect(executions.find(e=>e.automationId===task.id)?.status).toBe('RUNNING');});
 it('blocks concurrent execution unless permitted',()=>{expect(canRun(task,initialExecutions)).toBe(false);expect(canRun({...task,concurrent:true},initialExecutions)).toBe(true);});
 it('does not execute an archived automation',()=>{expect(canRun({...task,deleted:true},[])).toBe(false);});
 it('accepts only absolute paths within authorized directory',()=>{expect(authorizedPath('C:\\LAM\\scripts\\report.py',['C:\\LAM\\scripts'])).toBe(true);expect(authorizedPath('C:\\LAM\\scripts-other\\report.py',['C:\\LAM\\scripts'])).toBe(false);expect(authorizedPath('C:\\LAM\\scripts\\..\\report.py',['C:\\LAM\\scripts'])).toBe(false);expect(authorizedPath('report.py',['C:\\LAM\\scripts'])).toBe(false);});
 it('warns before critical settings changes during running processes',()=>{const current={root:'C:\\LAM\\scripts',maxProcesses:4,python:'python.exe',node:'node.exe'};expect(requiresSettingsConfirmation(current,{...current,maxProcesses:2},initialExecutions)).toBe(true);expect(requiresSettingsConfirmation(current,current,initialExecutions)).toBe(false);expect(requiresSettingsConfirmation(current,{...current,maxProcesses:2},[])).toBe(false);});
 it('redacts passwords and tokens in logs',()=>{expect(redact('password=private token:abc secret=hidden')).toBe('password=[OCULTO] token=[OCULTO] secret=[OCULTO]');});
});
describe('LAM scheduling in America/Monterrey',()=>{
 const now=new Date('2026-12-11T10:23:00-06:00');
 const input={type:'Intervalo',time:'11:00',date:'2026-12-12',interval:30,unit:'minutos',days:['1'],monthDay:1,cron:'0 2 * * *'};
 it('calculates interval next execution',()=>expect(nextSchedule(input,now)).toBe('2026-12-11T16:53:00.000Z'));
 it('preserves weekdays when editing a weekly schedule',()=>{expect(scheduleWeekDays('Lunes a viernes · 11:00')).toEqual(['1','2','3','4','5']);expect(scheduleWeekDays('Domingo · 03:00')).toEqual(['0']);expect(scheduleWeekDays('Mar, Jue · 11:00')).toEqual(['2','4']);});
 it('calculates selected weekly day',()=>expect(nextSchedule({...input,type:'Semanal'},now)).toBe('2026-12-14T17:00:00.000Z'));
 it('calculates monthly day',()=>expect(nextSchedule({...input,type:'Mensual'},now)).toBe('2027-01-01T17:00:00.000Z'));
 it('calculates daily Cron',()=>expect(nextSchedule({...input,type:'Cron'},now)).toBe('2026-12-12T08:00:00.000Z'));
 it('rejects invalid Cron ranges and malformed expressions',()=>{expect(validateCron('0 2 * * *')).toBe(true);expect(validateCron('99 2 * * *')).toBe(false);expect(validateCron('* * *')).toBe(false);expect(validateCron('*/0 * * * *')).toBe(false);});
 it('does not calculate invalid schedules',()=>{expect(nextSchedule({...input,type:'Cron',cron:'99 2 * * *'},now)).toBe(null);expect(nextSchedule({...input,type:'Semanal',days:[]},now)).toBe(null);expect(nextSchedule({...input,interval:0},now)).toBe(null);});
 it('rejects a past one-time date',()=>expect(nextSchedule({...input,type:'Única',date:'2026-12-10'},now)).toBe(null));
});

describe('AutoSchedule rules',()=>{
 const programs:ProgramStep[]=[{language:'Python',path:'D:\\ETL\\first.py',interpreter:'python.exe'},{language:'Node.js',path:'E:\\Bots\\second.js',interpreter:'node.exe'},{language:'Python',path:'C:\\Other\\third.py',interpreter:'python.exe'}];
 it('accepts absolute program paths outside the former root',()=>{expect(validProgramPath(programs[0]!.path)).toBe(true);expect(validProgramPath(programs[1]!.path)).toBe(true);expect(validProgramPath('\\\\server\\share\\app.py')).toBe(true);expect(validProgramPath('app.py')).toBe(false);});
 it('filters ETL and Bots using the selected category',()=>{const task={...initialAutomations[0]!,category:'Bots' as const};expect(inCategory(task,'ETL')).toBe(false);expect(inCategory(task,'Bots')).toBe(true);expect(inCategory(task,'all')).toBe(true);});
 it('completes Python then Node then Python in order',()=>{let execution={...initialExecutions[0]!,programs,completedSteps:0,logs:[]};execution=advanceProgram(execution) as typeof execution;expect(execution.completedSteps).toBe(1);expect(execution.status).toBe('RUNNING');expect(execution.logs[1]).toContain('Iniciando programa 2/3: Node.js');execution=advanceProgram(execution) as typeof execution;expect(execution.completedSteps).toBe(2);expect(execution.status).toBe('RUNNING');expect(execution.logs[3]).toContain('Iniciando programa 3/3: Python');execution=advanceProgram(execution) as typeof execution;expect(execution.completedSteps).toBe(3);expect(execution.status).toBe('SUCCESS');expect(execution.exitCode).toBe(0);});
 it('does not start another program after cancellation or failure',()=>{for(const status of ['CANCELLED','FAILED'] as const){const execution={...initialExecutions[0]!,status,programs,completedSteps:1};expect(advanceProgram(execution)).toEqual(execution);}});
 it('shows only the latest five executions for the selected automation',()=>{const rows=latestExecutions([...initialExecutions].reverse(),1);expect(rows).toHaveLength(5);expect(rows.every(e=>e.automationId===1)).toBe(true);expect(rows.map(e=>e.id)).toEqual([1048,1040,1032,1024,1016]);expect(latestExecutions(initialExecutions,999)).toEqual([]);});
});

it('classifies database ETL and Selenium/Outlook bots without unrelated tasks',()=>{expect(initialAutomations.filter(t=>automationCategory(t)==='ETL').map(t=>t.id)).toEqual([1,3,7]);expect(initialAutomations.filter(t=>automationCategory(t)==='Bots').map(t=>t.id)).toEqual([4,6]);expect(automationCategory(initialAutomations[4]!)).toBe('General');expect(inCategory(initialAutomations[4]!,'Bots')).toBe(false);expect(inCategory(initialAutomations[4]!,'all')).toBe(true);});
