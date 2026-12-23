export const stages = ["Applied", "Interview", "Offer", "Rejected"];
export const modes = ["Remote", "Hybrid", "On-site"];
export const types = ["Full-time", "Internship", "Contract", "Part-time"];
export function today(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
