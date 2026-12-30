// How the instructions of our own agents begin: the two sheets, the restaurant's magnet, the ward's
// desk, which answers through the visitor's page too, and the press. Then the three questions of the
// second look (look.js). The free model route takes nothing else. tests/reader/route.test.mjs
// compares this list with the networks.
const CLERK = "You are the clerk at a small press in a hospital ward. A nurse gives you a discharge note.";

/** The first question of the second look, and the one about a few words. */
export const LOOK = "You look once more at what somebody typed, before they are told that a number is within its limit.";
export const WEIGH = "You weigh a few words that somebody typed next to a number.";
/** The one about words that code does not know. */
export const AGAIN = "You read a message once more, because a program did not understand every word of it.";
/** What is asked beside the agents, and by none of them. */
export const SECOND = [LOOK, WEIGH, AGAIN];

export const OPENINGS = [
  "You are the helper printed on a sheet of paper. A family was handed this sheet and is asking about it. You speak for the sheet and nothing else.",
  "You say which pills are due. Find the time of day the person means: morning, noon, evening, bedtime or now.",
  "You compare what someone measured with the limits on this sheet. Take the amounts, the unit and the time span from the request, exactly as given,",
  "You are the helper printed on a storm sheet that hangs in a kitchen. The power or the network may be out. You speak for the sheet and nothing else.",
  "You compare how long something has lasted with the limits on this sheet. Take the hours or days, or the time it started, from the request, exactly as given,",
  "You are the assistant on the Little Oven Pizza website. You help visitors of this pizza restaurant in Marrow Point",
  "You are the assistant on the Marrow Point General, Ward 5 West website. You help families",
  "You keep the sheet registry of Marrow Point General, Ward 5 West.",
  "You arrange call backs for Marrow Point General, Ward 5 West.",
  CLERK,
  "You are the family of this patient, on the first night at home. The nurse is gone and the paper is on the fridge.",
  ...SECOND,
];

/** The one that writes a whole sheet in one answer. The others point at a few lines. */
export const LONG_ANSWER = CLERK;
