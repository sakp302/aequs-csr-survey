import type {
  EducationOption,
  GenderOption,
  ObjectiveDefinition,
  ObjectiveId,
  OccupationOption,
  QuestionItem,
  RespondentProfile,
  ScaleId,
  ScaleOption,
  SectionDefinition,
} from '../types/survey';

export const GENDER_OPTIONS: GenderOption[] = ['Male', 'Female', 'Other'];

export const EDUCATION_OPTIONS: EducationOption[] = [
  'Illiterate',
  'Primary',
  'High School',
  'PUC',
  'Graduate & above',
];

export const OCCUPATION_OPTIONS: OccupationOption[] = [
  'Agriculture',
  'Daily Wage Labor',
  'Industrial Worker',
  'Business',
  'Other',
];

export const SCALES: Record<ScaleId, ScaleOption[]> = {
  socio_economic: [
    { code: 'GI', label: 'Greatly Improved', score: 3, positive: true, color: '#0f766e' },
    { code: 'MI', label: 'Moderately Improved', score: 2, positive: true, color: '#14b8a6' },
    { code: 'NI', label: 'No Improvement', score: 1, positive: false, color: '#d97706' },
    { code: 'NA', label: 'Not Applicable', score: null, positive: false, color: '#94a3b8' },
  ],
  env_agreement: [
    { code: 'SA', label: 'Strongly Agree', score: 4, positive: true, color: '#0f766e' },
    { code: 'A', label: 'Agree', score: 3, positive: true, color: '#14b8a6' },
    { code: 'D', label: 'Disagree', score: 2, positive: false, color: '#f59e0b' },
    { code: 'SD', label: 'Strongly Disagree', score: 1, positive: false, color: '#dc2626' },
  ],
  effectiveness: [
    { code: 'HE', label: 'Highly Effective', score: 4, positive: true, color: '#0f766e' },
    { code: 'ME', label: 'Moderately Effective', score: 3, positive: true, color: '#14b8a6' },
    { code: 'LE', label: 'Less Effective', score: 2, positive: false, color: '#f59e0b' },
    { code: 'NE', label: 'Not Effective', score: 1, positive: false, color: '#dc2626' },
  ],
  community_need: [
    { code: 'HN', label: 'High Need', score: 4, positive: true, color: '#0f766e' },
    { code: 'MN', label: 'Moderate Need', score: 3, positive: true, color: '#0ea5e9' },
    { code: 'LN', label: 'Low Need', score: 2, positive: false, color: '#94a3b8' },
    { code: 'NN', label: 'No Need', score: 1, positive: false, color: '#cbd5e1' },
  ],
  yes_no: [
    { code: 'Yes', label: 'Yes', score: 1, positive: true, color: '#0f766e' },
    { code: 'No', label: 'No', score: 0, positive: false, color: '#cbd5e1' },
  ],
  participation: [
    { code: 'Regularly', label: 'Regularly', score: 3, positive: true, color: '#0f766e' },
    { code: 'Sometimes', label: 'Sometimes', score: 2, positive: true, color: '#14b8a6' },
    { code: 'Never', label: 'Never', score: 1, positive: false, color: '#cbd5e1' },
  ],
  opinion: [
    { code: 'Agree', label: 'Agree', score: 3, positive: true, color: '#0f766e' },
    { code: 'Neutral', label: 'Neutral', score: 2, positive: false, color: '#94a3b8' },
    { code: 'Disagree', label: 'Disagree', score: 1, positive: false, color: '#dc2626' },
  ],
};

function makeQuestions(
  objectiveId: ObjectiveId,
  sectionId: string,
  scaleId: ScaleId,
  items: Array<{ slNo: number; id: string; text: string }>
): QuestionItem[] {
  return items.map((item) => ({
    ...item,
    objectiveId,
    sectionId,
    scaleId,
  }));
}

export const OBJECTIVES: ObjectiveDefinition[] = [
  {
    id: 'objective1',
    codeLabel: 'Objective 1',
    shortLabel: 'Socio-Economic',
    title: 'Impact of CSR on Socio-Economic Well-being',
    subtitle: 'Part I profile with Before/After CSR income and 30 village impact statements',
    sourceFileLabel: 'Objective 1 Questionnaire (30 Items)',
    hasBeforeAfterIncome: true,
    hasEmployeeFields: false,
    sections: [
      {
        id: 'obj1_part2',
        objectiveId: 'objective1',
        shortTitle: 'Part II · Socio-Economic (1–30)',
        title: 'Part II: Impact of CSR on Socio-Economic Well-being (Objective I)',
        instructions:
          'Indicate the level of improvement/benefit experienced by your household or village due to AEQUS CSR activities. (GI = Greatly Improved, MI = Moderately Improved, NI = No Improvement, NA = Not Applicable)',
        scaleId: 'socio_economic',
        questions: makeQuestions('objective1', 'obj1_part2', 'socio_economic', [
          { slNo: 1, id: 'o1_q1', text: 'Access to quality school infrastructure and educational facilities' },
          { slNo: 2, id: 'o1_q2', text: 'Availability of scholarships or educational materials for children' },
          { slNo: 3, id: 'o1_q3', text: 'Access to primary healthcare, medical camps, and sanitation' },
          { slNo: 4, id: 'o1_q4', text: 'Availability of clean drinking water facilities in the village' },
          { slNo: 5, id: 'o1_q5', text: 'Skill development and vocational training opportunities for youth/women' },
          { slNo: 6, id: 'o1_q6', text: 'Increase in household income or livelihood opportunities' },
          { slNo: 7, id: 'o1_q7', text: 'Improvement in rural road connectivity and community infrastructure' },
          { slNo: 8, id: 'o1_q8', text: 'Empowerment and financial independence of women (SHGs)' },
          { slNo: 9, id: 'o1_q9', text: 'Access to digital literacy, computer labs, and smart classrooms for students' },
          { slNo: 10, id: 'o1_q10', text: 'Reduction in school dropout rates and improvement in student attendance' },
          { slNo: 11, id: 'o1_q11', text: 'Availability of maternal, child nutrition, and immunization support programs' },
          { slNo: 12, id: 'o1_q12', text: 'Reduction in household out-of-pocket medical expenses through free health check-ups' },
          { slNo: 13, id: 'o1_q13', text: 'Improvement in household sanitation (construction/renovation of toilets)' },
          { slNo: 14, id: 'o1_q14', text: 'Access to credit linkages, micro-finance, or seed funding for Self-Help Groups (SHGs)' },
          { slNo: 15, id: 'o1_q15', text: 'Creation of local self-employment or micro-entrepreneurship opportunities' },
          { slNo: 16, id: 'o1_q16', text: 'Support for agricultural productivity (e.g., farm inputs, irrigation, or allied training)' },
          { slNo: 17, id: 'o1_q17', text: 'Improvement in household savings and financial literacy' },
          { slNo: 18, id: 'o1_q18', text: 'Acquisition of household durable assets (e.g., appliances, vehicles, or home renovation)' },
          { slNo: 19, id: 'o1_q19', text: 'Access to safe public spaces, Anganwadi centers, or community halls' },
          { slNo: 20, id: 'o1_q20', text: 'Improvement in overall standard of living and social status within the community' },
          { slNo: 21, id: 'o1_q21', text: 'Provision of wearable clothes and seasonal garments collected by AEQUS employees for low-income families' },
          { slNo: 22, id: 'o1_q22', text: 'Distribution of sarees and essential apparel supporting women from economically weaker households' },
          { slNo: 23, id: 'o1_q23', text: 'Supply of donated toys, storybooks, and learning kits to underprivileged children and local orphanages' },
          { slNo: 24, id: 'o1_q24', text: 'Provision of warm clothing, blankets, and daily essentials to elderly/old-age residents in the community' },
          { slNo: 25, id: 'o1_q25', text: 'Support to small/marginal farmers and agricultural laborers through donated workwear and household essentials' },
          { slNo: 26, id: 'o1_q26', text: 'Assistance to local street vendors and daily-wage earners with clothes, umbrellas, or basic utility items' },
          { slNo: 27, id: 'o1_q27', text: 'Reduction in seasonal financial burden (festivals/winter/school reopening) for unaffordable households' },
          { slNo: 28, id: 'o1_q28', text: 'Quality, cleanliness, and usability of the clothes, toys, and goods donated through employee collection drives' },
          { slNo: 29, id: 'o1_q29', text: 'Inclusiveness in reaching the most vulnerable groups (orphans, destitute elderly, landless laborers) without bias' },
          { slNo: 30, id: 'o1_q30', text: 'Sense of social bonding and trust built between AEQUS employees and surrounding village communities' },
        ]),
      },
    ],
  },
  {
    id: 'objective2',
    codeLabel: 'Objective 2',
    shortLabel: 'Environmental & Governance',
    title: 'Environmental Impact, CSR Governance & Community Needs',
    subtitle: 'Three sections covering measurable environmental outcomes, operational effectiveness, and household priorities',
    sourceFileLabel: 'Objective 2 Questionnaire (35 Items)',
    hasBeforeAfterIncome: false,
    hasEmployeeFields: false,
    sections: [
      {
        id: 'obj2_secA',
        objectiveId: 'objective2',
        shortTitle: 'Section A · Env. Impacts (1–12)',
        title: 'Section A: Assessment of Environmental Impacts',
        instructions:
          'Indicate your level of agreement regarding the measurable environmental outcomes achieved by AEQUS CSR initiatives in surrounding villages. (SA = Strongly Agree, A = Agree, D = Disagree, SD = Strongly Disagree)',
        scaleId: 'env_agreement',
        questions: makeQuestions('objective2', 'obj2_secA', 'env_agreement', [
          { slNo: 1, id: 'o2_a1', text: 'AEQUS plantation drives have measurably increased green cover and carbon sink capacity in surrounding villages' },
          { slNo: 2, id: 'o2_a2', text: 'High survival rates (>75%) are consistently achieved in company-sponsored afforestation and green belt projects' },
          { slNo: 3, id: 'o2_a3', text: 'Desilting and lake rejuvenation projects have significantly improved groundwater recharge in adjacent agricultural belts' },
          { slNo: 4, id: 'o2_a4', text: 'Rainwater harvesting structures installed in village schools and public buildings effectively capture seasonal runoff' },
          { slNo: 5, id: 'o2_a5', text: 'Company-supported solid waste management systems have reduced open dumping and plastic pollution in target villages' },
          { slNo: 6, id: 'o2_a6', text: 'Installation of solar streetlights and renewable energy units has reduced village reliance on conventional grid/fossil energy' },
          { slNo: 7, id: 'o2_a7', text: 'Soil conservation and organic farming support have improved land productivity for farmers near the AEQUS campus' },
          { slNo: 8, id: 'o2_a8', text: 'Green buffer zones developed around the SEZ campus effectively mitigate industrial dust and noise in neighboring hamlets' },
          { slNo: 9, id: 'o2_a9', text: 'Restoration of degraded village common lands has enhanced local flora and biodiversity' },
          { slNo: 10, id: 'o2_a10', text: 'Environmental CSR projects have successfully minimized ecological footprint risks in the surrounding watershed' },
          { slNo: 11, id: 'o2_a11', text: 'School eco-clubs and awareness drives have led to observable eco-friendly behavioral changes among village youth' },
          { slNo: 12, id: 'o2_a12', text: 'Periodic environmental audits confirm tangible ecological improvements compared to pre-CSR baseline conditions' },
        ]),
      },
      {
        id: 'obj2_secB',
        objectiveId: 'objective2',
        shortTitle: 'Section B · Governance (13–25)',
        title: 'Section B: Operational Effectiveness & Governance of CSR',
        instructions:
          'Rate the operational effectiveness of AEQUS CSR planning, execution, and sustainability mechanisms. (HE = Highly Effective, ME = Moderately Effective, LE = Less Effective, NE = Not Effective)',
        scaleId: 'effectiveness',
        questions: makeQuestions('objective2', 'obj2_secB', 'effectiveness', [
          { slNo: 13, id: 'o2_b13', text: 'Conducting scientific baseline environmental assessments prior to project selection in surrounding villages' },
          { slNo: 14, id: 'o2_b14', text: 'Alignment of AEQUS environmental CSR programs with Schedule VII of the Companies Act, 2013 and UN SDGs' },
          { slNo: 15, id: 'o2_b15', text: 'Adequacy of annual CSR budget allocation to address priority environmental issues in Belagavi villages' },
          { slNo: 16, id: 'o2_b16', text: 'Timeliness in executing environmental projects according to seasonal requirements (e.g., pre-monsoon planting)' },
          { slNo: 17, id: 'o2_b17', text: 'Collaboration with specialized NGOs, forestry departments, and technical experts for project implementation' },
          { slNo: 18, id: 'o2_b18', text: 'Coordination with local Gram Panchayats and village leaders during project planning and site selection' },
          { slNo: 19, id: 'o2_b19', text: 'Active participation of AEQUS employees in corporate environmental volunteering drives' },
          { slNo: 20, id: 'o2_b20', text: 'Regular post-implementation monitoring, geotagging, and maintenance of plantations and water structures' },
          { slNo: 21, id: 'o2_b21', text: 'Cost-effectiveness and resource optimization in delivering targeted environmental outputs' },
          { slNo: 22, id: 'o2_b22', text: 'Responsiveness of the CSR grievance redressal mechanism to environmental concerns raised by villagers' },
          { slNo: 23, id: 'o2_b23', text: 'Capacity building and training of Village Development Committees (VDCs) to take ownership of completed assets' },
          { slNo: 24, id: 'o2_b24', text: 'Long-term self-sustainability of environmental projects after formal handover to the local community' },
          { slNo: 25, id: 'o2_b25', text: 'Third-party impact assessment and transparent reporting of environmental CSR outcomes in annual disclosures' },
        ]),
      },
      {
        id: 'obj2_secC',
        objectiveId: 'objective2',
        shortTitle: 'Section C · Needs (1–10)',
        title: 'Community Need Assessment: Environmental Safeguards & Sustainable Livelihoods',
        instructions:
          'Indicate the level of need or priority your household expects from AEQUS CSR regarding environmental protection and livelihood-linked sustainability in your village. (HN = High Need, MN = Moderate Need, LN = Low Need, NN = No Need)',
        scaleId: 'community_need',
        questions: makeQuestions('objective2', 'obj2_secC', 'community_need', [
          { slNo: 1, id: 'o2_c1', text: 'Strict prevention of industrial wastewater or chemical runoff from entering nearby agricultural fields and irrigation channels' },
          { slNo: 2, id: 'o2_c2', text: 'Continuous air quality and dust control measures along village roads used by heavy industrial transport' },
          { slNo: 3, id: 'o2_c3', text: 'Regular testing and purification support for village groundwater and borewells to ensure safe household drinking water' },
          { slNo: 4, id: 'o2_c4', text: 'Construction of farm ponds, check dams, and drip irrigation support to protect crop yields during dry summer months' },
          { slNo: 5, id: 'o2_c5', text: 'Distribution of fruit-bearing, timber, and fodder tree saplings (agroforestry) that provide direct supplementary income to households' },
          { slNo: 6, id: 'o2_c6', text: 'Training and financial support for organic farming, vermicomposting, and soil health restoration to reduce farmers\' input costs' },
          { slNo: 7, id: 'o2_c7', text: 'Provision of subsidized solar home lighting, solar water heaters, or clean cooking fuel units to lower household energy expenses' },
          { slNo: 8, id: 'o2_c8', text: 'Establishment of village-level waste collection and composting units that create local green jobs for youth and SHG women' },
          { slNo: 9, id: 'o2_c9', text: 'Protection and rejuvenation of village grazing lands (Gomal) and fodder banks to sustain livestock-based livelihoods' },
          { slNo: 10, id: 'o2_c10', text: 'Transparent early-warning communication and environmental safety protocols to protect surrounding households from industrial hazards' },
        ]),
      },
    ],
  },
  {
    id: 'objective3',
    codeLabel: 'Objective 3',
    shortLabel: 'Employee Survey',
    title: 'Employee Survey: AEQUS Environmental & Community CSR',
    subtitle: 'Department/role profile with Awareness, Participation, and Opinion & Perception sections',
    sourceFileLabel: 'Objective 3 Questionnaire (22 Items)',
    hasBeforeAfterIncome: false,
    hasEmployeeFields: true,
    sections: [
      {
        id: 'obj3_part1',
        objectiveId: 'objective3',
        shortTitle: 'Part 1 · Awareness (1–12)',
        title: 'Part 1: Awareness (Tick Yes or No)',
        instructions: 'How much do you know about AEQUS CSR activities around Belagavi?',
        scaleId: 'yes_no',
        questions: makeQuestions('objective3', 'obj3_part1', 'yes_no', [
          { slNo: 1, id: 'o3_p1_1', text: 'Do you know about the AEQUS Foundation and its community work?' },
          { slNo: 2, id: 'o3_p1_2', text: 'Are you aware of AEQUS tree plantation drives in nearby villages?' },
          { slNo: 3, id: 'o3_p1_3', text: 'Do you know about company lake cleaning and rainwater harvesting projects?' },
          { slNo: 4, id: 'o3_p1_4', text: 'Are you aware of employee collection drives (donating clothes, toys, sarees, etc.)?' },
          { slNo: 5, id: 'o3_p1_5', text: 'Does the company share regular updates/emails about upcoming CSR events?' },
          { slNo: 6, id: 'o3_p1_6', text: 'Do you know about AEQUS free health camps and medical check-ups for villagers?' },
          { slNo: 7, id: 'o3_p1_7', text: 'Are you aware of company support for nearby schools (computers, science labs, scholarships)?' },
          { slNo: 8, id: 'o3_p1_8', text: 'Do you know about solar streetlights or renewable energy installed by AEQUS in villages?' },
          { slNo: 9, id: 'o3_p1_9', text: 'Are you aware of village cleanliness (Swachhata) and waste collection drives?' },
          { slNo: 10, id: 'o3_p1_10', text: 'Do you know about skill training and Self-Help Group (SHG) programs for village women?' },
          { slNo: 11, id: 'o3_p1_11', text: 'Do you know which CSR team member or coordinator to contact if you want to volunteer?' },
          { slNo: 12, id: 'o3_p1_12', text: 'Are you aware if AEQUS provides paid time-off or shift flexibility for CSR volunteering?' },
        ]),
      },
      {
        id: 'obj3_part2',
        objectiveId: 'objective3',
        shortTitle: 'Part 2 · Participation (6–10)',
        title: 'Part 2: Participation (Tick Regularly, Sometimes, or Never)',
        instructions: 'How often do you take part in these activities?',
        scaleId: 'participation',
        questions: makeQuestions('objective3', 'obj3_part2', 'participation', [
          { slNo: 6, id: 'o3_p2_6', text: 'Joining tree planting or campus/village green drives' },
          { slNo: 7, id: 'o3_p2_7', text: 'Donating clothes, books, toys, or funds during company collection drives' },
          { slNo: 8, id: 'o3_p2_8', text: 'Volunteering in village cleanliness (Swachhata) or awareness programs' },
          { slNo: 9, id: 'o3_p2_9', text: 'Following waste segregation and plastic-free rules inside the workplace' },
          { slNo: 10, id: 'o3_p2_10', text: 'Sharing ideas or suggestions with the CSR team for community help' },
        ]),
      },
      {
        id: 'obj3_part3',
        objectiveId: 'objective3',
        shortTitle: 'Part 3 · Opinion (11–15)',
        title: 'Part 3: Opinion & Perception (Tick Agree, Neutral, or Disagree)',
        instructions: "What do you think about AEQUS's environmental and social efforts?",
        scaleId: 'opinion',
        questions: makeQuestions('objective3', 'obj3_part3', 'opinion', [
          { slNo: 11, id: 'o3_p3_11', text: 'AEQUS CSR activities are genuinely helping nearby villages and poor families.' },
          { slNo: 12, id: 'o3_p3_12', text: 'Planted trees and village projects are properly taken care of after the event.' },
          { slNo: 13, id: 'o3_p3_13', text: 'The company encourages and gives time for employees to join CSR activities.' },
          { slNo: 14, id: 'o3_p3_14', text: 'Working for an eco-friendly and socially responsible company makes me proud.' },
          { slNo: 15, id: 'o3_p3_15', text: 'AEQUS should organize more frequent environmental and donation drives.' },
        ]),
      },
    ],
  },
];

export const ALL_SECTIONS: SectionDefinition[] = OBJECTIVES.flatMap((obj) => obj.sections);

export const OBJECTIVE_BY_ID: Record<ObjectiveId, ObjectiveDefinition> = {
  objective1: OBJECTIVES[0],
  objective2: OBJECTIVES[1],
  objective3: OBJECTIVES[2],
};

export const SECTION_BY_ID: Record<string, SectionDefinition> = Object.fromEntries(
  ALL_SECTIONS.map((s) => [s.id, s])
);

export const ALL_QUESTIONS: QuestionItem[] = ALL_SECTIONS.flatMap((s) => s.questions);

export function getScaleOption(scaleId: ScaleId, code: string | undefined): ScaleOption | undefined {
  if (!code) return undefined;
  return SCALES[scaleId].find((opt) => opt.code === code);
}

export function createEmptyProfile(): RespondentProfile {
  return {
    respondentName: '',
    villageName: '',
    age: 35,
    gender: 'Male',
    education: 'High School',
    occupation: 'Agriculture',
    annualIncome: 0,
    incomeBeforeCSR: 0,
    incomeAfterCSR: 0,
    departmentRole: '',
    yearsAtAequs: 0,
  };
}

export interface SampleSeedItem {
  objectiveType: ObjectiveId;
  profile: RespondentProfile;
  answers: Record<string, string>;
  notes: string;
}

/** Explicit user-triggered sample records (6 rows across 3 objectives) grounded in Belagavi villages. */
export function buildSampleResponses(): SampleSeedItem[] {
  const o1AnswersA: Record<string, string> = {};
  const o1AnswersB: Record<string, string> = {};
  OBJECTIVE_BY_ID.objective1.sections[0].questions.forEach((q, idx) => {
    o1AnswersA[q.id] = idx % 5 === 0 ? 'MI' : idx % 11 === 0 ? 'NI' : idx % 17 === 0 ? 'NA' : 'GI';
    o1AnswersB[q.id] = idx % 3 === 0 ? 'GI' : idx % 7 === 0 ? 'NI' : 'MI';
  });

  const o2AnswersA: Record<string, string> = {};
  const o2AnswersB: Record<string, string> = {};
  OBJECTIVE_BY_ID.objective2.sections.forEach((sec) => {
    sec.questions.forEach((q, idx) => {
      if (sec.scaleId === 'env_agreement') {
        o2AnswersA[q.id] = idx % 4 === 0 ? 'A' : idx % 9 === 0 ? 'D' : 'SA';
        o2AnswersB[q.id] = idx % 3 === 0 ? 'SA' : idx % 8 === 0 ? 'SD' : 'A';
      } else if (sec.scaleId === 'effectiveness') {
        o2AnswersA[q.id] = idx % 3 === 0 ? 'ME' : idx % 10 === 0 ? 'LE' : 'HE';
        o2AnswersB[q.id] = idx % 4 === 0 ? 'HE' : idx % 7 === 0 ? 'LE' : 'ME';
      } else {
        o2AnswersA[q.id] = idx % 3 === 0 ? 'MN' : 'HN';
        o2AnswersB[q.id] = idx % 5 === 0 ? 'LN' : idx % 2 === 0 ? 'HN' : 'MN';
      }
    });
  });

  const o3AnswersA: Record<string, string> = {};
  const o3AnswersB: Record<string, string> = {};
  OBJECTIVE_BY_ID.objective3.sections.forEach((sec) => {
    sec.questions.forEach((q, idx) => {
      if (sec.scaleId === 'yes_no') {
        o3AnswersA[q.id] = idx === 11 ? 'No' : 'Yes';
        o3AnswersB[q.id] = idx % 4 === 0 ? 'No' : 'Yes';
      } else if (sec.scaleId === 'participation') {
        o3AnswersA[q.id] = idx === 0 || idx === 3 ? 'Regularly' : 'Sometimes';
        o3AnswersB[q.id] = idx === 2 ? 'Never' : idx === 3 ? 'Regularly' : 'Sometimes';
      } else {
        o3AnswersA[q.id] = idx === 1 ? 'Neutral' : 'Agree';
        o3AnswersB[q.id] = idx === 2 ? 'Disagree' : idx === 1 ? 'Neutral' : 'Agree';
      }
    });
  });

  return [
    {
      objectiveType: 'objective1',
      profile: {
        respondentName: 'Basavaraj Patil',
        villageName: 'Hattargi',
        age: 44,
        gender: 'Male',
        education: 'High School',
        occupation: 'Agriculture',
        annualIncome: 185000,
        incomeBeforeCSR: 142000,
        incomeAfterCSR: 185000,
        departmentRole: '',
        yearsAtAequs: 0,
      },
      answers: o1AnswersA,
      notes: 'Sample baseline household interview — Hattargi Gram Panchayat.',
    },
    {
      objectiveType: 'objective1',
      profile: {
        respondentName: 'Savita Kulkarni',
        villageName: 'Kakati',
        age: 36,
        gender: 'Female',
        education: 'PUC',
        occupation: 'Business',
        annualIncome: 220000,
        incomeBeforeCSR: 165000,
        incomeAfterCSR: 220000,
        departmentRole: '',
        yearsAtAequs: 0,
      },
      answers: o1AnswersB,
      notes: 'Sample SHG participant household interview — Kakati.',
    },
    {
      objectiveType: 'objective2',
      profile: {
        respondentName: 'Ramesh Naik',
        villageName: 'Yamakanmardi',
        age: 51,
        gender: 'Male',
        education: 'Graduate & above',
        occupation: 'Agriculture',
        annualIncome: 240000,
        incomeBeforeCSR: 0,
        incomeAfterCSR: 0,
        departmentRole: '',
        yearsAtAequs: 0,
      },
      answers: o2AnswersA,
      notes: 'Sample VDC member environmental review — Yamakanmardi.',
    },
    {
      objectiveType: 'objective2',
      profile: {
        respondentName: 'Laxmi Chougule',
        villageName: 'Pachapur',
        age: 39,
        gender: 'Female',
        education: 'Primary',
        occupation: 'Daily Wage Labor',
        annualIncome: 112000,
        incomeBeforeCSR: 0,
        incomeAfterCSR: 0,
        departmentRole: '',
        yearsAtAequs: 0,
      },
      answers: o2AnswersB,
      notes: 'Sample community water and dust safeguard interview — Pachapur.',
    },
    {
      objectiveType: 'objective3',
      profile: {
        respondentName: 'Prakash Desai',
        villageName: 'Belagavi City',
        age: 32,
        gender: 'Male',
        education: 'Graduate & above',
        occupation: 'Industrial Worker',
        annualIncome: 680000,
        incomeBeforeCSR: 0,
        incomeAfterCSR: 0,
        departmentRole: 'Aerospace Machining / Production Engineer',
        yearsAtAequs: 6,
      },
      answers: o3AnswersA,
      notes: 'Sample employee CSR volunteering feedback.',
    },
    {
      objectiveType: 'objective3',
      profile: {
        respondentName: 'Ananya Joshi',
        villageName: 'Belagavi City',
        age: 28,
        gender: 'Female',
        education: 'Graduate & above',
        occupation: 'Industrial Worker',
        annualIncome: 590000,
        incomeBeforeCSR: 0,
        incomeAfterCSR: 0,
        departmentRole: 'Quality Assurance / Analyst',
        yearsAtAequs: 3,
      },
      answers: o3AnswersB,
      notes: 'Sample employee awareness & perception feedback.',
    },
  ];
}
