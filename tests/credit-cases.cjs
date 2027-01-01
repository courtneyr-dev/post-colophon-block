// 36 distinct fixtures matching every row across the 9 groups of Coverage.md.
module.exports = [
	// 1. Audio and video (4)
	{
		id: 'av1',
		targetType: 'audio',
		rangeStart: '00:00',
		rangeEnd: '00:12',
		label: 'Interview opening',
		statement:
			'I re-recorded the first 12 seconds after the interview.',
	},
	{
		id: 'av2',
		targetType: 'audio',
		language: 'Spanish',
		rangeStart: '02:14',
		rangeEnd: '02:48',
		label: 'Spanish narration',
		statement:
			'Only the Spanish narration in this interval uses a synthetic voice.',
	},
	{
		id: 'av3',
		targetType: 'audio',
		label: 'Field recording and theme',
		contributor: 'Jo',
		role: 'Field recording',
		statement: 'Jo recorded the birds. Sam composed the theme.',
	},
	{
		id: 'av4',
		targetType: 'video',
		rangeStart: '01:00',
		rangeEnd: '01:45',
		label: 'Installation demo',
		statement: 'I played the installation at twice its recorded speed.',
	},
	// 2. Reporting (4)
	{
		id: 'rep1',
		targetType: 'block-anchor',
		anchor: 'results',
		location: 'Paragraph 2',
		label: 'Interviewee summary',
		statement: 'I summarized the interviewee’s reply in paragraph two.',
	},
	{
		id: 'rep2',
		targetType: 'block-anchor',
		anchor: 'stat-18',
		location: 'Table 4',
		label: '18% figure',
		sourceLabel: 'Table 4',
		sourceUrl: 'https://example.org/report#table-4',
		statement: 'Table 4 supports the 18% figure.',
	},
	{
		id: 'rep3',
		targetType: 'manual',
		label: 'Archive search scope',
		review: {
			reviewer: 'Author',
			date: '2026-12-31',
			method: 'Searched 2025 archive',
			limits: 'Excluded undated entries.',
		},
	},
	{
		id: 'rep4',
		targetType: 'block-anchor',
		anchor: 'vote-count',
		label: 'Vote count correction',
		sourceLabel: 'Revised minutes',
		sourceUrl: 'https://example.org/minutes-revised',
		statement:
			'The revised minutes list 17 votes. I previously reported 16.',
	},
	// 3. Data (4)
	{
		id: 'dat1',
		targetType: 'block-anchor',
		anchor: 'poll-chart',
		label: 'Survey chart axis',
		statement: 'The axis starts at 40%. Of 50 replies, 24 said yes.',
	},
	{
		id: 'dat2',
		targetType: 'block-anchor',
		anchor: 'results-table',
		label: 'Table cleaning',
		review: {
			reviewer: 'Author',
			date: '2026-12-31',
			method: 'Removed two duplicate rows',
			limits: 'Kept blanks as unknown.',
		},
	},
	{
		id: 'dat3',
		targetType: 'image',
		label: 'Route map',
		contributor: 'Jo',
		role: 'Cartographer',
		withheld: 'I rounded the route endpoints.',
		exactCoordinates: '40.7128,-74.0060',
	},
	{
		id: 'dat4',
		targetType: 'block-anchor',
		anchor: 'rate-calc',
		label: 'Rate calculator example',
		statement: 'Three hours at $20 per hour gives $60 before tax.',
	},
	// 4. Development (4)
	{
		id: 'dev1',
		targetType: 'code',
		anchor: 'reg-block',
		label: 'Registration example',
		statement: 'AI drafted the sample.',
		review: {
			reviewer: 'Author',
			date: '2026-12-31',
			environment: 'WordPress 7.2',
			method: 'Save and reopen',
			limits: 'Checked on WordPress 7.2 only.',
		},
	},
	{
		id: 'dev2',
		targetType: 'code',
		anchor: 'cli-out',
		label: 'Terminal output',
		statement: 'This example omits eight repeated lines.',
	},
	{
		id: 'dev3',
		targetType: 'url',
		label: 'Playground blueprint',
		sourceLabel: 'Demo blueprint',
		sourceUrl: 'https://example.org/blueprint.json',
		statement:
			'The demo uses sample orders and a mock payment service.',
	},
	{
		id: 'dev4',
		targetType: 'block-anchor',
		anchor: 'bench',
		label: 'Benchmark series',
		review: {
			reviewer: 'Author',
			date: '2026-12-31',
			environment: 'PHP 8.2',
			method: 'Median of five warm-cache runs',
			limits: 'Single local machine.',
		},
	},
	// 5. Accessibility (4)
	{
		id: 'a11y1',
		targetType: 'image',
		label: 'Diagram alt text',
		contributor: 'Jo',
		statement: 'Jo wrote the description.',
		review: {
			reviewer: 'Lee',
			date: '2026-12-31',
			method: 'Compared alt text with diagram',
		},
	},
	{
		id: 'a11y2',
		targetType: 'video',
		rangeStart: '00:00',
		rangeEnd: '03:20',
		label: 'Caption speaker names',
		review: {
			reviewer: 'Author',
			date: '2026-12-31',
			method: 'Corrected speaker names through 03:20',
			limits: 'Timing remains unchecked.',
		},
	},
	{
		id: 'a11y3',
		targetType: 'block-anchor',
		anchor: 'intro-es-mx',
		language: 'es-MX',
		label: 'Spanish introduction',
		review: {
			reviewer: 'Ana',
			date: '2026-12-31',
			limits: 'Reviewed es-MX introduction only.',
		},
	},
	{
		id: 'a11y4',
		targetType: 'manual',
		label: 'Dialog focus check',
		review: {
			reviewer: 'Author',
			date: '2026-12-31',
			environment: 'VoiceOver and Safari',
			method: 'Opened and closed dialog via keyboard',
			limits: 'Focus failed to return on close.',
		},
	},
	// 6. Education (4)
	{
		id: 'edu1',
		targetType: 'manual',
		label: 'Advance review copy',
		statement:
			'The publisher supplied an advance copy. Pages refer to that edition.',
	},
	{
		id: 'edu2',
		targetType: 'block-anchor',
		anchor: 'scripture-1',
		label: 'Scripture excerpt',
		statement:
			'The quotation uses the 1917 edition. The commentary is mine.',
	},
	{
		id: 'edu3',
		targetType: 'manual',
		label: 'Workshop adaptation',
		contributor: 'Jo',
		statement:
			'I shortened Jo’s exercise for a 30-minute class. I haven’t taught it yet.',
	},
	{
		id: 'edu4',
		targetType: 'page-slide',
		location: 'Answers 1–5',
		label: 'Quiz answer key',
		statement: 'AI suggested distractors.',
		review: {
			reviewer: 'Lee',
			date: '2026-12-31',
			method: 'Checked answers 1–5',
			limits: 'Not piloted with learners.',
		},
	},
	// 7. Files and interactive media (4)
	{
		id: 'file1',
		targetType: 'page-slide',
		location: 'Slides 1–12',
		label: 'HTML slide alternative',
		sourceLabel: 'HTML version',
		sourceUrl: 'https://example.org/slides-html',
		statement: 'The HTML version covers slides 1–12.',
	},
	{
		id: 'file2',
		targetType: 'page-slide',
		location: 'Columns A–C',
		label: 'Worksheet cells',
		statement:
			'Column C contains projections. Columns A and B contain observations.',
	},
	{
		id: 'file3',
		targetType: 'manual',
		label: '3D vessel model',
		statement:
			'I reconstructed the missing handle and doubled the model scale.',
	},
	{
		id: 'file4',
		targetType: 'url',
		label: 'Third-party chart embed',
		sourceLabel: 'External chart',
		sourceUrl: 'https://charts.example.org/live/9',
		review: {
			reviewer: 'Author',
			date: '2026-12-01',
			limits: 'Provider can update this chart at any time.',
		},
	},
	// 8. People and rights (4)
	{
		id: 'pr1',
		targetType: 'manual',
		label: 'Data and charts',
		contributor: 'Kim',
		role: 'Data curation; Visualization',
		statement: 'Kim collected data and produced the charts.',
	},
	{
		id: 'pr2',
		targetType: 'manual',
		label: 'Sponsor review',
		statement: 'The sponsor saw a draft and had no approval rights.',
	},
	{
		id: 'pr3',
		targetType: 'manual',
		label: 'Product roundup relationships',
		statement:
			'I borrowed A, received B as a gift and earn commission on C.',
	},
	{
		id: 'pr4',
		targetType: 'image',
		label: 'Cover photograph rights',
		contributor: 'Jo',
		license: 'all-rights-reserved',
		statement:
			'The article uses CC BY. Jo retains all rights to the cover.',
	},
	// 9. Privacy and uncertainty (4)
	{
		id: 'priv1',
		targetType: 'image',
		label: 'Customer screenshot',
		withheld: 'I replaced customer names in the screenshot.',
		originalNames: 'Bob Smith',
	},
	{
		id: 'priv2',
		targetType: 'manual',
		label: 'Composite scenario',
		withheld: 'This scenario combines three experiences.',
	},
	{
		id: 'priv3',
		targetType: 'manual',
		label: 'AI workflow stages',
		statement:
			'I used AI for search terms and wrote the conclusion myself.',
	},
	{
		id: 'priv4',
		targetType: 'manual',
		label: 'Sampling limits',
		review: {
			reviewer: 'Author',
			date: '2026-12-31',
			method: 'Checked 4 of 20 entries',
			limits: 'The remaining 16 entries are unchecked.',
		},
	},
];
