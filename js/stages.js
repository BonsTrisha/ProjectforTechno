const STAGES = [];
function registerStage(stage) {
  STAGES.push(stage);
}

const TYPE_LABELS = {
  multiple: "MULTIPLE CHOICE",
  truefalse: "TRUE OR FALSE",
  identification: "IDENTIFICATION",
  matching: "MATCHING"
};

// Multiple choice: answer must match one option EXACTLY (same characters).
function mc(question, options, answer, explanation, hint, xp = 100) {
  return { type: "multiple", label: TYPE_LABELS.multiple, question, options, answer, explanation, hint, xp };
}

// True/False: answer is "True" or "False".
function tf(question, answer, explanation, hint, xp = 100) {
  return { type: "truefalse", label: TYPE_LABELS.truefalse, question, options: ["True", "False"], answer, explanation, hint, xp };
}

// Identification (typed answer): "accepted" is a list of other spellings that also count.
function ident(question, answer, accepted, explanation, hint, xp = 125) {
  return { type: "identification", label: TYPE_LABELS.identification, question, answer, accepted: accepted || [], explanation, hint, xp };
}

// Matching: pairs is [["item", "its match"], ...]. Every match must be different.
function match(question, pairs, explanation, hint, xp = 150) {
  return {
    type: "matching",
    label: TYPE_LABELS.matching,
    question,
    pairs: pairs.map(([item, answer]) => ({ item, answer })),
    choices: pairs.map(p => p[1]),
    explanation,
    hint,
    xp
  };
}

// Picture question (multiple choice where the picture holds the puzzle)
function imgq(question, image, options, answer, explanation, hint, xp = 125) {
  return { type: "multiple", label: TYPE_LABELS.multiple, question, image, options, answer, explanation, hint, xp, fixedOrder: true };
}
