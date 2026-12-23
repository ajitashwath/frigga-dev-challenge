import { today, stages, modes, types } from "../shared.js";
export function examples() {
  return [
    ["Linear", "Frontend Engineer", "San Francisco, CA", 0, 0, 0, true],
    ["Spotify", "Product Designer", "New York, NY", 0, 1, 0],
    ["Vercel", "Software Engineer", "Austin, TX", 0, 0, 1],
    ["Airbnb", "Design Engineer", "San Francisco, CA", 0, 2, 0],
    ["Figma", "Product Engineer", "New York, NY", 1, 1, 0, true],
    ["Notion", "Full Stack Developer", "San Francisco, CA", 1, 2, 0],
    ["Dropbox", "Frontend Developer", "Seattle, WA", 1, 0, 2],
    ["Stripe", "Software Engineer", "Seattle, WA", 2, 0, 0, true],
    ["Canva", "UI Engineer", "Denver, CO", 2, 1, 0],
    ["GitHub", "Backend Engineer", "San Francisco, CA", 3, 0, 0],
    ["Pinterest", "Product Designer", "New York, NY", 3, 2, 0],
  ].map(([company, role, location, s, m, t, starred = false], index) => {
    const date = new Date();
    date.setDate(date.getDate() - index * 2 - 1);
    return {
      company,
      role,
      location,
      stage: stages[s],
      mode: modes[m],
      type: types[t],
      starred,
      date: today(date),
      notes:
        s === 1
          ? "Prepare a project walkthrough and questions for the team."
          : "",
    };
  });
}
