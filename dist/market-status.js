export const activeMarketIds=['ai','creator','education','privacy'];
export const isAvailableMarket=id=>activeMarketIds.includes(id);
export const marketDescriptions={
 gaming:'Games, game-development and virtual worlds.',
 health:'Fitness, sleep, wellness and evidence-based health education.',
 finance:'Budgeting, saving, investing education and financial safety.',
 robotics:'Beginner electronics, simulations and robotics education.',
 social:'Friendships, communities and safer social connection.',
 identity:'Virtual clothing, digital identity and design.'
};
export const isPublishingGoal=g=>!!g&&(g.publishing===true||['shorts','design','fashion-creator'].includes(g.id));
export const goalGroup=g=>g?.group||'Start here';
