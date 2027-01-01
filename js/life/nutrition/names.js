// The words for nutrients, groups and reasons; [name, unit, digits after the point, short name for the rim]
import { w } from '../words.js';
export const NUT = {
  kcal: [w('Energy'), 'kcal', 0], protein: [w('Protein'), 'g', 0], carbs: [w('Carbohydrates'), 'g', 0], fat: [w('Fat'), 'g', 0], sat: [w('Saturated fat'), 'g', 0], fibre: [w('Fibre'), 'g', 0], sugar: [w('Sugar'), 'g', 0], free: [w('of this free sugar'), 'g', 0], omega3: [w('Omega-3'), 'g', 1], omega6: [w('Omega-6'), 'g', 1],
  iron: [w('Iron'), 'mg', 1], calcium: [w('Calcium'), 'mg', 0], magnesium: [w('Magnesium'), 'mg', 0], zinc: [w('Zinc'), 'mg', 1], potassium: [w('Potassium'), 'mg', 0], sodium: [w('Sodium'), 'mg', 0],
  a: [w('Vitamin A'), 'µg', 0], c: [w('Vitamin C'), 'mg', 0], d: [w('Vitamin D'), 'µg', 1], e: [w('Vitamin E'), 'mg', 1], k: [w('Vitamin K'), 'µg', 0], b12: [w('Vitamin B12'), 'µg', 1, w('B12')], folate: [w('Folate'), 'µg', 0]
};
export const SET = { icmr: w('India (ICMR-NIN)'), nasem: w('USA and Canada (National Academies)'), efsa: w('Europe (EFSA)'), who: w('World (WHO)') }, WHOSE = { icmr: 'ICMR-NIN', nasem: w('USA and Canada'), efsa: 'EFSA', who: 'WHO' };
export const GROUP = { veg: w('Vegetables'), fruit: w('Fruit'), grain: w('Grains'), root: w('Roots and tubers'), pulse: w('Pulses and soya'), nut: w('Nuts and seeds'), milk: w('Milk and curd'), egg: w('Eggs'), fish: w('Fish and seafood'), meat: w('Meat'), fat: w('Fats and oils'), other: w('Other') };
// the portions as foods.json names them, kept here so that the translation finds them
export const SAY = [w('1 bowl'), w('1 cup'), w('1 glass'), w('1 handful'), w('1 piece'), w('1 pinch'), w('1 plate'), w('1 slice'), w('1 tablespoon'), w('1 teaspoon'), w('1 tin'), w('1/2 piece'), w('1/4 piece'), w('2 cloves'), w('2 handfuls'), w('2 pieces'), w('2 teaspoons'), w('3 pieces'), w('4 tablespoons'), w('8 pieces'), w('8 slices')];
export const HAS = { gluten: w('Gluten'), milk: w('Milk'), egg: w('Egg'), peanut: w('Peanuts'), nuts: w('Tree nuts'), soya: w('Soya'), fish: w('Fish'), shellfish: w('Shellfish'), sesame: w('Sesame') };
export const DIET = { all: w('I eat everything'), egg: w('Vegetarian with eggs'), veg: w('Vegetarian'), vegan: w('Vegan') };
