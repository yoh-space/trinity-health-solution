type Label = [string, string];
type Question = { key: string; title: Label; options: Record<string, Label> };
type Guide = { name: Label; questions: Question[] };
const support: Question = {
  key: "support",
  title: ["How would you like support?", "ምን ዓይነት ድጋፍ ይፈልጋሉ?"],
  options: {
    education: ["Practical guidance", "ተግባራዊ ምክር"],
    review: ["Review my current plan", "ዕቅዴን ይገምግሙ"],
    discussion: ["Discuss privately", "በግል እንወያይ"],
  },
};
export const guides: Record<string, Guide> = {
  preconception: {
    name: ["Preparing for pregnancy", "ለእርግዝና ዝግጅት"],
    questions: [
      {
        key: "timing",
        title: ["Where are you in planning?", "ዝግጅትዎ በምን ደረጃ ነው?"],
        options: {
          exploring: ["Exploring options", "አማራጮችን እያየሁ ነው"],
          planning: ["Planning ahead", "በዝግጅት ላይ"],
          trying: ["Trying now", "አሁን እየሞከርኩ ነው"],
        },
      },
      support,
    ],
  },
  pregnancy: {
    name: ["Pregnancy", "እርግዝና"],
    questions: [
      {
        key: "stage",
        title: ["Current trimester", "የእርግዝና ደረጃ"],
        options: {
          first: ["First", "የመጀመሪያ"],
          second: ["Second", "ሁለተኛ"],
          third: ["Third", "ሦስተኛ"],
          unsure: ["Unsure", "እርግጠኛ አይደለሁም"],
        },
      },
      support,
    ],
  },
  breastfeeding: {
    name: ["Breastfeeding", "ጡት ማጥባት"],
    questions: [
      {
        key: "focus",
        title: ["What would you like to discuss?", "ስለ ምን መወያየት ይፈልጋሉ?"],
        options: {
          latch: ["Position and latch", "አቀማመጥና ጡት አያያዝ"],
          milk: ["Milk supply", "የወተት መጠን"],
          food: ["Nutrition while nursing", "የእናት አመጋገብ"],
          other: ["Other", "ሌላ"],
        },
      },
      support,
    ],
  },
  counselling: {
    name: ["Counselling", "ምክክር"],
    questions: [
      {
        key: "topic",
        title: ["What matters most today?", "ዛሬ ምን ይበልጥ ያሳስብዎታል?"],
        options: {
          family: ["Family support", "የቤተሰብ ድጋፍ"],
          habits: ["Daily habits", "የዕለት ተዕለት ልምዶች"],
          wellbeing: ["Wellbeing", "ደህንነት"],
          private: ["Discuss in session", "በምክክር ጊዜ እገልጻለሁ"],
        },
      },
      support,
    ],
  },
};
export function availableGuides(type: string, child: boolean) {
  return Object.keys(guides).filter((key) =>
    key === "counselling" ? type === "counselling" : !child,
  );
}
