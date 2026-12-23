export const services = {
  meals: [
    "Plan meals",
    "የምግብ ዕቅድ",
    "restaurant-outline",
    "/public/food",
    "/(app)/(tabs)/food",
  ],
  calculator: [
    "Calculate nutrition needs",
    "የምግብ ፍላጎቴን አስላ",
    "calculator-outline",
    "/calculator",
    "/calculator",
  ],
  infant: [
    "Feed my baby",
    "የሕፃን አመጋገብ",
    "happy-outline",
    "/public/infant-feeding",
    "/public/infant-feeding",
  ],
  maternal: [
    "Pregnancy & breastfeeding",
    "እርግዝናና ጡት ማጥባት",
    "heart-outline",
    "/maternal",
    "/maternal",
  ],
  care: [
    "Contact the care team",
    "የጤና ቡድኑን ያነጋግሩ",
    "people-outline",
    "/public/care",
    "/(app)/(tabs)/care",
  ],
  opal: [
    "Ask Opal",
    "ኦፓልን ይጠይቁ",
    "chatbubble-outline",
    "/public/opal",
    "/(app)/(tabs)/opal",
  ],
  learn: [
    "Explore lessons",
    "ትምህርቶችን ያስሱ",
    "book-outline",
    "/public/learn",
    "/(app)/(tabs)/learn",
  ],
} as const;
export type Service = keyof typeof services;
export function serviceRoute(key: Service, signedIn: boolean) {
  return services[key][signedIn ? 4 : 3];
}
