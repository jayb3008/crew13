// Who is who in Crew13 HQ. Both views and the side panel read this.
export const STAGE = { plan: ['#5b36e8', '#4526c0', 'Plan'], build: ['#d9301c', '#a82010', 'Build'], check: ['#00857f', '#005f5b', 'Check'], pages: ['#c2187f', '#8c0b5b', 'Pages'], design: ['#1672dc', '#084a96', 'Design'], guest: ['#6b6480', '#4a4460', 'Visitors'], lead: ['#ffc21a', '#d99a00', 'Lead'] };
// id: number, name, stage, skin, hair colour, hair style, extra
export const SK = ['#f3c9a5', '#d9a071', '#b57a4b', '#8a5532'], HR = ['#2b1a16', '#4a2c1a', '#7a4a22', '#b8752e', '#1a1a24', '#8f8a96'];
export const TEAM = {
  planner: [1, 'Planner', 'plan', 1, 0, 'bun'], architect: [2, 'Architect', 'plan', 0, 5, 'short', 'glasses'],
  'backend-dev': [3, 'Backend', 'build', 2, 0, 'short', 'beard'], 'web-dev': [4, 'Web', 'build', 1, 1, 'long'], 'mobile-dev': [5, 'Mobile', 'build', 3, 4, 'curly', 'phones'], devops: [6, 'DevOps', 'build', 0, 3, 'cap', 'beard'],
  tester: [7, 'Tester', 'check', 2, 0, 'long', 'glasses'], 'code-reviewer': [8, 'Code review', 'check', 1, 4, 'side', 'glasses'], 'security-reviewer': [9, 'Security', 'check', 3, 0, 'short', 'shades'],
  'lp-copywriter': [10, 'Copywriter', 'pages', 0, 2, 'bun'], 'lp-designer': [11, 'Page designer', 'pages', 2, 4, 'side'], 'lp-builder': [12, 'Page builder', 'pages', 1, 0, 'turban', 'beard'], 'lp-checker': [13, 'Page checker', 'pages', 3, 0, 'curly', 'glasses'],
  'ui-designer': [14, 'Screens', 'design', 1, 1, 'long', 'phones'], 'ui-reviewer': [15, 'UI review', 'design', 0, 0, 'short', 'glasses'], 'brand-designer': [16, 'Brand', 'design', 2, 3, 'cap'] };
export const nameOf = t => TEAM[t]?.[1] ?? (t === 'lead' ? 'Lead' : t === 'general-purpose' ? 'Helper' : t);
export const colorOf = t => STAGE[TEAM[t]?.[2] ?? (t === 'lead' ? 'lead' : 'guest')];

