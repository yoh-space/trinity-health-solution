// Keep stored choices stable across web, native and Convex.
export const choices = {
  health: {
    general: ["No known condition", "የታወቀ ሕመም የለም"],
    diabetes: ["Diabetes", "ስኳር"],
    hypertension: ["High blood pressure", "የደም ግፊት"],
    cholesterol: ["High cholesterol", "ከፍተኛ ኮሌስትሮል"],
    care: [
      "Pregnancy, breastfeeding, medical diet, other or multiple conditions",
      "እርግዝና፣ ጡት ማጥባት፣ የሕክምና አመጋገብ ወይም ሌላ ሕመም",
    ],
  },
  diet: {
    mixed: ["Mixed diet", "የተቀላቀለ"],
    plantBased: ["Plant-based", "ከዕፅዋት"],
    fasting: ["Fasting foods", "የጾም ምግብ"],
  },
  budget: { economy: ["Low cost", "ዝቅተኛ ወጪ"], flexible: ["Flexible", "ተለዋዋጭ"] },
  feeding: {
    breast: ["Breast milk", "የጡት ወተት"],
    formula: ["Formula", "ፎርሙላ"],
    mixed: ["Mixed feeding", "የተቀላቀለ"],
    complementary: ["Complementary feeding", "ተጨማሪ ምግብ"],
    review: ["Prematurity or feeding difficulties", "ያለጊዜ መወለድ ወይም የመመገብ ችግር"],
  },
  sex: { female: ["Female", "ሴት"], male: ["Male", "ወንድ"] },
  activity: {
    sedentaryConfined: ["Confined to bed", "አልጋ ላይ"],
    verySedentary: ["Very little movement", "በጣም ዝቅተኛ"],
    sedentary: ["Mostly seated", "በአብዛኛው ቁጭ"],
    light: ["Light", "ቀላል"],
    lightModerate: ["Light to moderate", "ቀላል እስከ መካከለኛ"],
    moderate: ["Moderate", "መካከለኛ"],
    heavy: ["Heavy", "ከባድ"],
    veryHeavy: ["Very heavy", "በጣም ከባድ"],
  },
};
export const headings = {
  health: ["Health background", "የጤና ሁኔታ"],
  diet: ["Food preference", "የምግብ ምርጫ"],
  budget: ["Budget", "በጀት"],
  feeding: ["Feeding", "አመጋገብ"],
  sex: ["Sex for adult calculations", "ለስሌት የሚውል ጾታ"],
  activity: ["Activity", "እንቅስቃሴ"],
};
export const allergens = {
  none: ["No known allergies", "የታወቀ አለርጂ የለም"],
  egg: ["Egg", "እንቁላል"],
  nuts: ["Nuts", "ለውዝ"],
  dairy: ["Dairy", "ወተት"],
  sesame: ["Sesame", "ሰሊጥ"],
  wheat: ["Wheat", "ስንዴ"],
  soy: ["Soy", "አኩሪ አተር"],
  fish: ["Fish", "ዓሣ"],
  other: ["Other or uncertain", "ሌላ ወይም እርግጠኛ አይደለሁም"],
};
