#!/usr/bin/env python3
"""Writes data/life/foods.json: what is in 100 g of the foods of the nutrition page.

Source: USDA National Nutrient Database for Standard Reference, Release 28 (public domain), as the SQLite copy usda.sql3 of
github.com/alyssaq/usda-sqlite.   Usage: python3 tools/life/foods.py usda.sql3
A food is one entry of that table (number), or a mixture {number: share} that is calculated here; the rest of a mixture is water.
buy = how much of a price item (kg, l or dozen, see foodcost.json) is needed for one gram on the plate. For cooked food it comes from the
protein of the raw and the cooked entry, for raw food from the share that is thrown away (peel, stone, bone)."""
import json, pathlib, sqlite3, sys

N = {'kcal': [208], 'protein': [203], 'carbs': [205], 'fat': [204], 'sat': [606], 'fibre': [291], 'sugar': [269], 'omega3': [619, 629, 621], 'omega6': [618], 'iron': [303], 'calcium': [301], 'magnesium': [304], 'zinc': [309],
     'potassium': [306], 'sodium': [307], 'a': [320], 'c': [401], 'd': [328], 'e': [323], 'k': [430], 'b12': [418], 'folate': [435]}
FREE = {'sugar', 'jaggery', 'honey', 'chocolate'}   # all their sugar counts as free sugar; in the other foods it is their own
UNITS = {**dict.fromkeys(('protein', 'carbs', 'fat', 'sat', 'fibre', 'sugar', 'omega3', 'omega6'), 'g'), 'kcal': 'kcal', **dict.fromkeys(('iron', 'calcium', 'magnesium', 'zinc', 'potassium', 'sodium', 'c', 'e'), 'mg'), **dict.fromkeys(('a', 'd', 'k', 'b12', 'folate'), 'µg')}
G, M, S = 'gluten', 'milk', 'soya'
# id | English | Hindi | number or mixture | group | kind | portion g | portion in words | allergens | buy: item, raw number or factor | look: form, colours
F = [
 ('rice', 'White rice, cooked', 'सफ़ेद चावल, पका', 20445, 'grain', 'plant', 150, '1 bowl', [], ('rice', 20444), ('grains', '#fbf7ea')),
 ('rice-brown', 'Brown rice, cooked', 'भूरा चावल, पका', 20037, 'grain', 'plant', 150, '1 bowl', [], ('rice', 20036), ('grains', '#c79a63')),
 ('roti', 'Chapati, whole wheat', 'चपाती (आटे की)', 28285, 'grain', 'plant', 40, '1 piece', [G], ('wheat-flour', .7), ('flat', '#d9a566', '#8a5a2b')),
 ('naan', 'Naan', 'नान', 28307, 'grain', 'plant', 90, '1 piece', [G, M], ('wheat-flour', .65), ('flat', '#eed3a0', '#a86d2f')),
 ('bajra-roti', 'Pearl millet flatbread (bajra roti)', 'बाजरे की रोटी', {20647: .62}, 'grain', 'plant', 60, '1 piece', [], ('millet', .62), ('flat', '#a89a83', '#5f5341')),
 ('jowar-roti', 'Sorghum flatbread (jowar roti)', 'ज्वार की रोटी', {20648: .62}, 'grain', 'plant', 60, '1 piece', [], ('sorghum', .62), ('flat', '#ddc9ab', '#8f7350')),
 ('idli', 'Idli (steamed rice and urad cake)', 'इडली', {20444: .27, 16083: .09, 2047: .006}, 'grain', 'plant', 45, '1 piece', [], ('rice', .3), ('flat', '#fdfaf0', '#e6dfc9')),
 ('dosa', 'Dosa', 'डोसा', {20444: .38, 16083: .12, 4582: .04, 2047: .007}, 'grain', 'plant', 90, '1 piece', [], ('rice', .42), ('flat', '#dfae62', '#a06524')),
 ('poha', 'Poha (flattened rice with onion and peas)', 'पोहा', {20444: .3, 11282: .14, 11305: .08, 16087: .04, 4582: .04, 2047: .006}, 'grain', 'plant', 180, '1 bowl', ['peanut'], ('rice', .32), ('grains', '#f2cf55')),
 ('bread', 'White bread', 'सफ़ेद ब्रेड', 18069, 'grain', 'plant', 28, '1 slice', [G], ('bread', 1.0), ('slices', '#f4dfb4', '#c98d45')),
 ('whole-bread', 'Wholemeal bread', 'आटे की ब्रेड', 18075, 'grain', 'plant', 32, '1 slice', [G], ('bread', 1.0), ('slices', '#c4945a', '#7a4d22')),
 ('pita', 'Wholemeal pita bread', 'साबुत गेहूँ की पीटा रोटी', 18042, 'grain', 'plant', 64, '1 piece', [G], ('bread', 1.0), ('flat', '#d9b27a', '#9a6b34')),
 ('tortilla', 'Maize tortilla', 'मक्के की टॉर्टिया', 18363, 'grain', 'plant', 26, '1 piece', [], ('maize-flour', .55), ('flat', '#f0cf73', '#b98a2f')),
 ('ugali', 'Stiff maize porridge (ugali, sadza, pap)', 'मक्के का गाढ़ा दलिया (उगाली)', {20320: .3}, 'grain', 'plant', 250, '1 bowl', [], ('maize-flour', .3), ('chunks', '#fdf6df')),
 ('oats', 'Oat porridge', 'जई का दलिया', 8121, 'grain', 'plant', 234, '1 bowl', [G], ('oats', .18), ('bowl', '#e2cfa8')),
 ('pasta', 'Pasta, cooked', 'पास्ता, पका', 20421, 'grain', 'plant', 180, '1 plate', [G], ('pasta', 20420), ('strips', '#f1d383')),
 ('whole-pasta', 'Wholemeal pasta, cooked', 'आटे का पास्ता, पका', 20125, 'grain', 'plant', 180, '1 plate', [G], ('pasta', 20124), ('strips', '#b98755')),
 ('rice-noodles', 'Rice noodles, cooked', 'चावल के नूडल्स, पके', 20134, 'grain', 'plant', 176, '1 bowl', [], None, ('strips', '#f8f3e6')),
 ('soba', 'Buckwheat noodles (soba), cooked', 'सोबा नूडल्स, पके', 20115, 'grain', 'plant', 114, '1 bowl', [G], None, ('strips', '#9b8067')),
 ('couscous', 'Couscous, cooked', 'कुसकुस, पका', 20029, 'grain', 'plant', 157, '1 bowl', [G], None, ('grains', '#edcf86')),
 ('bulgur', 'Bulgur, cooked', 'बुलगुर दलिया, पका', 20013, 'grain', 'plant', 182, '1 bowl', [G], ('bulgur', 20012), ('grains', '#b98a4e')),
 ('quinoa', 'Quinoa, cooked', 'किनोआ, पका', 20137, 'grain', 'plant', 185, '1 bowl', [], None, ('grains', '#dcc79c')),
 ('barley', 'Pearl barley, cooked', 'जौ, पका', 20006, 'grain', 'plant', 157, '1 bowl', [G], None, ('grains', '#d9c4a0')),
 ('millet', 'Millet, cooked', 'बाजरा/कंगनी, पका', 20032, 'grain', 'plant', 174, '1 bowl', [], ('millet', 20031), ('grains', '#ecd57e')),
 ('buckwheat', 'Buckwheat, cooked', 'कुट्टू, पका', 20010, 'grain', 'plant', 168, '1 bowl', [], ('buckwheat', 20008), ('grains', '#8b6a4a')),
 ('teff', 'Teff, cooked', 'टेफ़, पका', 20143, 'grain', 'plant', 252, '1 bowl', [], ('teff', 20142), ('grains', '#7b4c2c')),
 ('popcorn', 'Popcorn without fat', 'बिना तेल के पॉपकॉर्न', 19806, 'grain', 'plant', 16, '2 handfuls', [], ('maize', 1.05), ('florets', '#fff4cf')),
 ('potato', 'Potato, boiled', 'आलू, उबला', 11367, 'root', 'plant', 150, '1 piece', [], ('potatoes', 1.2), ('chunks', '#f0d78d')),
 ('sweetpotato', 'Sweet potato, baked', 'शकरकंद, भुना', 11508, 'root', 'plant', 130, '1 piece', [], ('sweet-potatoes', 1.35), ('chunks', '#e8833a')),
 ('cassava', 'Cassava', 'कसावा (टैपिओका कंद)', 11134, 'root', 'plant', 150, '1 bowl', [], ('cassava', 1.19), ('chunks', '#fbf3df')),
 ('yam', 'Yam, cooked', 'जिमीकंद, पका', 11602, 'root', 'plant', 136, '1 bowl', [], ('yam', 1.2), ('chunks', '#efe3c4')),
 ('taro', 'Taro, cooked', 'अरबी, पकी', 11519, 'root', 'plant', 132, '1 bowl', [], None, ('chunks', '#d8c7cf')),
 ('plantain', 'Plantain, cooked', 'कच्चा केला, पका', 9278, 'root', 'plant', 154, '1 bowl', [], ('plantains', 1.54), ('rounds', '#efc353')),
 ('dal', 'Dal (thin lentil stew without fat)', 'दाल (बिना तड़के)', {16070: .55}, 'pulse', 'plant', 200, '1 bowl', [], ('lentils', .2), ('bowl', '#e2a93b')),
 ('lentils', 'Lentils, cooked', 'मसूर, पकी', 16070, 'pulse', 'plant', 150, '1 bowl', [], ('lentils', 16069), ('grains', '#8d6a45')),
 ('toor', 'Pigeon peas (toor dal), cooked', 'अरहर/तूर दाल, पकी', 16102, 'pulse', 'plant', 150, '1 bowl', [], ('pigeon-peas', 16101), ('grains', '#e6b648')),
 ('mung', 'Mung beans, cooked', 'मूँग, पकी', 16081, 'pulse', 'plant', 150, '1 bowl', [], ('mung', 16080), ('beans', '#7d8b3d')),
 ('urad', 'Urad beans, cooked', 'उड़द, पकी', 16084, 'pulse', 'plant', 150, '1 bowl', [], ('urad', 16083), ('beans', '#4d4a44')),
 ('chickpeas', 'Chickpeas, cooked', 'छोले/चना, पका', 16057, 'pulse', 'plant', 150, '1 bowl', [], ('chickpeas', 16056), ('whole', '#dcae66')),
 ('kidney', 'Kidney beans, cooked', 'राजमा, पका', 16033, 'pulse', 'plant', 150, '1 bowl', [], ('beans', 16032), ('beans', '#8f2f2b')),
 ('blackbeans', 'Black beans, cooked', 'काली फली (ब्लैक बीन्स), पकी', 16015, 'pulse', 'plant', 150, '1 bowl', [], ('beans', 16014), ('beans', '#2f2a30')),
 ('cowpeas', 'Black-eyed peas, cooked', 'लोबिया, पका', 16063, 'pulse', 'plant', 150, '1 bowl', [], ('cowpeas', 16062), ('beans', '#e9d6ae')),
 ('fava', 'Broad beans (ful), cooked', 'बाकला, पका', 16053, 'pulse', 'plant', 150, '1 bowl', [], ('beans', 16052), ('beans', '#a5794c')),
 ('peas', 'Green peas, cooked', 'हरी मटर, पकी', 11305, 'pulse', 'plant', 80, '1 handful', [], None, ('whole', '#6fb345')),
 ('edamame', 'Green soya beans (edamame)', 'हरी सोयाबीन', 11212, 'pulse', 'plant', 80, '1 handful', [S], None, ('beans', '#8fbf4a')),
 ('soya', 'Soya beans, cooked', 'सोयाबीन, पकी', 16109, 'pulse', 'plant', 120, '1 bowl', [S], ('soybeans', 16108), ('whole', '#e1c88e')),
 ('tofu', 'Tofu, firm', 'टोफ़ू (सोया पनीर)', 16427, 'pulse', 'plant', 100, '1 piece', [S], None, ('chunks', '#fbf5e4')),
 ('tempeh', 'Tempeh', 'टेम्पे', 16114, 'pulse', 'plant', 80, '1 piece', [S], None, ('chunks', '#c49a68')),
 ('soydrink', 'Soya drink, plain', 'सोया दूध, सादा', 16120, 'pulse', 'plant', 240, '1 glass', [S], None, ('glass', '#f3e8cb')),
 ('hummus', 'Hummus', 'हम्मस', 16158, 'pulse', 'plant', 60, '4 tablespoons', ['sesame'], None, ('bowl', '#e0bd83')),
 ('peanuts', 'Peanuts, roasted', 'मूँगफली, भुनी', 16390, 'nut', 'plant', 30, '1 handful', ['peanut'], ('groundnuts', 1.05), ('nuts', '#cf9a58')),
 ('peanut-butter', 'Peanut butter', 'मूँगफली का मक्खन', 16167, 'nut', 'plant', 16, '1 tablespoon', ['peanut'], None, ('drop', '#b97a3b')),
 ('almonds', 'Almonds', 'बादाम', 12061, 'nut', 'plant', 28, '1 handful', ['nuts'], None, ('nuts', '#a9672f')),
 ('walnuts', 'Walnuts', 'अखरोट', 12155, 'nut', 'plant', 28, '1 handful', ['nuts'], None, ('nuts', '#c49462')),
 ('cashews', 'Cashew nuts', 'काजू', 12087, 'nut', 'plant', 28, '1 handful', ['nuts'], ('cashews', 1.0), ('nuts', '#eedcb4')),
 ('pistachios', 'Pistachios', 'पिस्ता', 12151, 'nut', 'plant', 28, '1 handful', ['nuts'], None, ('nuts', '#a9b75f')),
 ('sesame', 'Sesame seeds', 'तिल', 12023, 'nut', 'plant', 9, '1 tablespoon', ['sesame'], ('sesame', 1.0), ('seeds', '#ead8ad')),
 ('sunflower-seeds', 'Sunflower seeds', 'सूरजमुखी के बीज', 12036, 'nut', 'plant', 28, '1 handful', [], None, ('seeds', '#8f8a80')),
 ('pumpkinseeds', 'Pumpkin seeds', 'कद्दू के बीज', 12014, 'nut', 'plant', 28, '1 handful', [], None, ('seeds', '#7f9a55')),
 ('flax', 'Linseed (flax)', 'अलसी', 12220, 'nut', 'plant', 10, '1 tablespoon', [], None, ('seeds', '#8a4a22')),
 ('chia', 'Chia seeds', 'चिया बीज', 12006, 'nut', 'plant', 12, '1 tablespoon', [], None, ('seeds', '#4b4a4d')),
 ('coconut', 'Coconut, fresh', 'नारियल, ताज़ा', 12104, 'nut', 'plant', 40, '1 piece', [], None, ('wedges', '#fdfcf7', '#6d4526')),
 ('spinach', 'Spinach, cooked', 'पालक, पकी', 11458, 'veg', 'plant', 90, '1 handful', [], ('leafy', 1.45), ('leaves', '#2f7d3a')),
 ('amaranth', 'Amaranth leaves, cooked', 'चौलाई का साग, पका', 11004, 'veg', 'plant', 90, '1 handful', [], ('leafy', 1.3), ('leaves', '#7b2f4a')),
 ('moringa', 'Moringa leaves, cooked', 'सहजन के पत्ते, पके', 11223, 'veg', 'plant', 42, '1 handful', [], ('leafy', 1.6), ('leaves', '#3f8f3c')),
 ('greens', 'Mustard greens, cooked', 'सरसों का साग, पका', 11271, 'veg', 'plant', 140, '1 bowl', [], ('leafy', 1.2), ('leaves', '#4d8b2d')),
 ('kale', 'Kale, cooked', 'केल, पका', 11234, 'veg', 'plant', 90, '1 handful', [], ('leafy', 1.4), ('leaves', '#2d6a49')),
 ('cabbage', 'Cabbage', 'पत्ता गोभी', 11109, 'veg', 'plant', 80, '1 handful', [], ('cabbage', 1.25), ('leaves', '#b9d98c')),
 ('broccoli', 'Broccoli, cooked', 'ब्रोकोली, पकी', 11091, 'veg', 'plant', 80, '1 handful', [], None, ('florets', '#3e8d3f')),
 ('cauliflower', 'Cauliflower, cooked', 'फूल गोभी, पकी', 11136, 'veg', 'plant', 80, '1 handful', [], ('cauliflower', 1.5), ('florets', '#f6efd9')),
 ('carrot', 'Carrot', 'गाजर', 11124, 'veg', 'plant', 80, '1 piece', [], ('carrots', 1.12), ('rounds', '#ef7f22')),
 ('tomato', 'Tomato', 'टमाटर', 11529, 'veg', 'plant', 80, '1 piece', [], ('tomatoes', 1.1), ('wedges', '#e23b2e', '#b51f1b')),
 ('onion', 'Onion', 'प्याज़', 11282, 'veg', 'plant', 40, '1/2 piece', [], ('onions', 1.11), ('rounds', '#d9a4c0')),
 ('garlic', 'Garlic', 'लहसुन', 11215, 'veg', 'plant', 6, '2 cloves', [], ('garlic', 1.15), ('nuts', '#f7efe0')),
 ('ginger', 'Ginger', 'अदरक', 11216, 'veg', 'plant', 6, '1 teaspoon', [], ('ginger', 1.07), ('chunks', '#d9b26a')),
 ('cucumber', 'Cucumber', 'खीरा', 11205, 'veg', 'plant', 80, '8 slices', [], ('cucumbers', 1.03), ('rounds', '#cfe8a6', '#3f8a3a')),
 ('aubergine', 'Aubergine, cooked', 'बैंगन, पका', 11210, 'veg', 'plant', 100, '1 bowl', [], ('aubergines', 1.25), ('chunks', '#5b3168')),
 ('okra', 'Okra, cooked', 'भिंडी, पकी', 11279, 'veg', 'plant', 80, '1 handful', [], ('okra', 1.16), ('rounds', '#6da045')),
 ('pumpkin', 'Pumpkin, cooked', 'कद्दू, पका', 11423, 'veg', 'plant', 120, '1 bowl', [], ('pumpkin', 1.45), ('chunks', '#eb9a2c')),
 ('bottle-gourd', 'Bottle gourd, cooked', 'लौकी, पकी', 11219, 'veg', 'plant', 120, '1 bowl', [], None, ('chunks', '#d8ebb8')),
 ('bitter-gourd', 'Bitter gourd, cooked', 'करेला, पका', 11025, 'veg', 'plant', 80, '1 handful', [], None, ('rounds', '#79a63c')),
 ('pepper', 'Red pepper', 'लाल शिमला मिर्च', 11821, 'veg', 'plant', 80, '1/2 piece', [], None, ('strips', '#d92b27')),
 ('green-pepper', 'Green pepper', 'हरी शिमला मिर्च', 11333, 'veg', 'plant', 80, '1/2 piece', [], None, ('strips', '#4f9d3a')),
 ('beans', 'Green beans, cooked', 'हरी फलियाँ, पकी', 11053, 'veg', 'plant', 80, '1 handful', [], None, ('strips', '#4b8f38')),
 ('beet', 'Beetroot, cooked', 'चुकंदर, पका', 11081, 'veg', 'plant', 80, '1 piece', [], ('beetroots', 1.5), ('rounds', '#8c1d4c')),
 ('radish', 'Radish', 'मूली', 11429, 'veg', 'plant', 80, '1 handful', [], None, ('rounds', '#fdeff2', '#d8375f')),
 ('mushroom', 'Mushrooms', 'मशरूम', 11260, 'veg', 'plant', 80, '1 handful', [], None, ('slices', '#efe5d6', '#b79a7a')),
 ('lettuce', 'Lettuce', 'सलाद पत्ता', 11253, 'veg', 'plant', 40, '1 handful', [], ('lettuce', 1.3), ('leaves', '#8cc152')),
 ('pak-choi', 'Pak choi, cooked', 'पाक चोई, पकी', 11117, 'veg', 'plant', 85, '1 handful', [], None, ('leaves', '#6faf4b')),
 ('maize', 'Sweetcorn, cooked', 'स्वीट कॉर्न, पका', 11168, 'veg', 'plant', 80, '1 handful', [], None, ('whole', '#f7c93a')),
 ('nori', 'Nori seaweed', 'नोरी (समुद्री शैवाल)', 11446, 'veg', 'plant', 10, '1 handful', [], None, ('leaves', '#1d3b2f')),
 ('avocado', 'Avocado', 'एवोकाडो', 9037, 'fruit', 'plant', 80, '1/2 piece', [], ('avocados', 1.35), ('wedges', '#c9d97a', '#3c5a2a')),
 ('banana', 'Banana', 'केला', 9040, 'fruit', 'plant', 110, '1 piece', [], ('bananas', 1.56), ('rounds', '#f6e29a')),
 ('apple', 'Apple', 'सेब', 9003, 'fruit', 'plant', 150, '1 piece', [], ('apples', 1.11), ('wedges', '#fbf0cf', '#c62e2b')),
 ('orange', 'Orange', 'संतरा', 9200, 'fruit', 'plant', 130, '1 piece', [], ('oranges', 1.37), ('wedges', '#f79a2b', '#e0761a')),
 ('mango', 'Mango', 'आम', 9176, 'fruit', 'plant', 165, '1 piece', [], ('mangoes', 1.41), ('chunks', '#f9b233')),
 ('papaya', 'Papaya', 'पपीता', 9226, 'fruit', 'plant', 145, '1 bowl', [], ('papayas', 1.61), ('chunks', '#f27f45')),
 ('guava', 'Guava', 'अमरूद', 9139, 'fruit', 'plant', 100, '1 piece', [], None, ('wedges', '#f5b7a6', '#9cc05a')),
 ('pineapple', 'Pineapple', 'अनानास', 9266, 'fruit', 'plant', 130, '1 bowl', [], None, ('chunks', '#f7d94c')),
 ('grapes', 'Grapes', 'अंगूर', 9132, 'fruit', 'plant', 100, '1 handful', [], None, ('whole', '#a7c957')),
 ('watermelon', 'Watermelon', 'तरबूज़', 9326, 'fruit', 'plant', 200, '1 bowl', [], ('watermelons', 1.92), ('wedges', '#e94b4b', '#3f8a3a')),
 ('lemon', 'Lemon', 'नींबू', 9150, 'fruit', 'plant', 15, '1/4 piece', [], ('lemons', 1.9), ('wedges', '#fbe45c', '#e3c21c')),
 ('strawberries', 'Strawberries', 'स्ट्रॉबेरी', 9316, 'fruit', 'plant', 100, '1 handful', [], None, ('whole', '#dd2f3a')),
 ('berries', 'Blueberries', 'ब्लूबेरी', 9050, 'fruit', 'plant', 100, '1 handful', [], None, ('whole', '#4a5fa5')),
 ('kiwi', 'Kiwi fruit', 'कीवी', 9148, 'fruit', 'plant', 75, '1 piece', [], None, ('rounds', '#9ac53e', '#6b4a26')),
 ('pear', 'Pear', 'नाशपाती', 9252, 'fruit', 'plant', 150, '1 piece', [], None, ('wedges', '#f8f1cf', '#b7bf45')),
 ('pomegranate', 'Pomegranate', 'अनार', 9286, 'fruit', 'plant', 90, '1 handful', [], None, ('whole', '#b0163a')),
 ('jackfruit', 'Jackfruit', 'कटहल', 9144, 'fruit', 'plant', 120, '1 bowl', [], None, ('chunks', '#f4c64a')),
 ('dates', 'Dates', 'खजूर', 9087, 'fruit', 'plant', 24, '3 pieces', [], ('dates', 1.11), ('nuts', '#6a3a1c')),
 ('raisins', 'Raisins', 'किशमिश', 9298, 'fruit', 'plant', 30, '1 handful', [], None, ('nuts', '#4a2a35')),
 ('olives', 'Olives', 'जैतून', 9195, 'fruit', 'plant', 30, '8 pieces', [], None, ('whole', '#7c8f3a')),
 ('milk', 'Milk, whole', 'दूध, फुल क्रीम', 1211, 'milk', 'milk', 240, '1 glass', [M], ('milk', .97), ('glass', '#ffffff')),
 ('curd', 'Curd / plain yogurt', 'दही', 1116, 'milk', 'milk', 125, '1 bowl', [M], ('yogurt', 1.0), ('bowl', '#fffdf6')),
 ('buttermilk', 'Buttermilk', 'छाछ', 1088, 'milk', 'milk', 240, '1 glass', [M], None, ('glass', '#fbf8ec')),
 ('paneer', 'Fresh cheese (like paneer)', 'पनीर जैसा ताज़ा चीज़', 1228, 'milk', 'milk', 50, '1 piece', [M], None, ('chunks', '#fffaf0')),
 ('cheese', 'Hard cheese (cheddar)', 'चीज़ (चेडर)', 1009, 'milk', 'milk', 30, '1 slice', [M], ('cheese', 1.0), ('slices', '#f5b93c', '#e09a22')),
 ('feta', 'Feta cheese', 'फ़ेटा चीज़', 1019, 'milk', 'milk', 30, '1 slice', [M], ('cheese', 1.0), ('chunks', '#fdfaf2')),
 ('egg', 'Egg, boiled', 'अंडा, उबला', 1129, 'egg', 'egg', 50, '1 piece', ['egg'], ('eggs', 'dozen'), ('egg', '#ffffff', '#f5b52a')),
 ('salmon', 'Salmon, cooked', 'सैल्मन मछली, पकी', 15237, 'fish', 'fish', 100, '1 piece', ['fish'], None, ('fillet', '#f29b76')),
 ('sardines', 'Sardines from a tin', 'सार्डिन मछली (डिब्बे की)', 15088, 'fish', 'fish', 85, '1 tin', ['fish'], ('sardines', 1.35), ('fillet', '#9fb0bd')),
 ('tuna', 'Tuna from a tin', 'टूना मछली (डिब्बे की)', 15121, 'fish', 'fish', 85, '1 tin', ['fish'], ('tuna', 1.35), ('fillet', '#d3a893')),
 ('mackerel', 'Mackerel, cooked', 'बांगड़ा मछली, पकी', 15047, 'fish', 'fish', 100, '1 piece', ['fish'], ('fish', 2.0), ('fillet', '#8ea3b4')),
 ('fish', 'Carp, cooked', 'कार्प मछली (रोहू जैसी), पकी', 15009, 'fish', 'fish', 100, '1 piece', ['fish'], ('fish', 2.2), ('fillet', '#cdbd9b')),
 ('cod', 'Cod, cooked', 'कॉड मछली, पकी', 15016, 'fish', 'fish', 100, '1 piece', ['fish'], None, ('fillet', '#f4efe4')),
 ('tilapia', 'Tilapia, cooked', 'तिलापिया मछली, पकी', 15262, 'fish', 'fish', 100, '1 piece', ['fish'], ('fish', 2.2), ('fillet', '#efe6d6')),
 ('shrimp', 'Shrimps, cooked', 'झींगा, पका', 15271, 'fish', 'fish', 85, '1 handful', ['shellfish'], None, ('nuts', '#f3936f')),
 ('chicken', 'Chicken breast, roasted', 'चिकन ब्रेस्ट, भुना', 5064, 'meat', 'meat', 100, '1 piece', [], ('chicken', 2.0), ('fillet', '#e3b27b')),
 ('chicken-leg', 'Chicken thigh, roasted', 'चिकन (जाँघ), भुना', 5098, 'meat', 'meat', 100, '1 piece', [], ('chicken', 2.0), ('fillet', '#b9783f')),
 ('goat', 'Goat, cooked', 'बकरे का मांस, पका', 17169, 'meat', 'meat', 100, '1 bowl', [], ('goat', 1.7), ('chunks', '#7a4128')),
 ('lamb', 'Lamb, roasted', 'भेड़ का मांस, भुना', 17013, 'meat', 'meat', 100, '1 piece', [], ('goat', 1.7), ('fillet', '#8b4a33')),
 ('beef', 'Beef, lean, minced, cooked', 'बीफ़ कीमा, पका', 23563, 'meat', 'meat', 100, '1 piece', [], ('beef', 1.31), ('chunks', '#6e3a24')),
 ('pork', 'Pork, lean, cooked', 'सूअर का मांस, पका', 10042, 'meat', 'meat', 100, '1 piece', [], ('pork', 1.35), ('fillet', '#d79a83')),
 ('liver', 'Chicken liver, cooked', 'चिकन कलेजी, पकी', 5028, 'meat', 'meat', 60, '2 pieces', [], None, ('chunks', '#5a2b1f')),
 ('oil', 'Sunflower oil', 'सूरजमुखी का तेल', 4506, 'fat', 'plant', 5, '1 teaspoon', [], ('oil', 'litre'), ('drop', '#f4d35a')),
 ('rapeseed-oil', 'Rapeseed oil (canola)', 'रेपसीड (कैनोला) तेल', 4582, 'fat', 'plant', 5, '1 teaspoon', [], ('oil', 'litre'), ('drop', '#f0c63e')),
 ('mustard-oil', 'Mustard oil', 'सरसों का तेल', 4583, 'fat', 'plant', 5, '1 teaspoon', [], ('mustard-oil', 'litre'), ('drop', '#d99a1f')),
 ('soya-oil', 'Soya oil', 'सोया तेल', 4044, 'fat', 'plant', 5, '1 teaspoon', [], ('oil', 'litre'), ('drop', '#efd069')),
 ('peanut-oil', 'Peanut oil', 'मूँगफली का तेल', 4042, 'fat', 'plant', 5, '1 teaspoon', ['peanut'], ('peanut-oil', 'litre'), ('drop', '#eac05a')),
 ('olive-oil', 'Olive oil', 'जैतून का तेल', 4053, 'fat', 'plant', 5, '1 teaspoon', [], ('olive-oil', 'litre'), ('drop', '#9fa23a')),
 ('palm-oil', 'Palm oil', 'ताड़ (पाम) का तेल', 4055, 'fat', 'plant', 5, '1 teaspoon', [], ('palm-oil', 'litre'), ('drop', '#d4502a')),
 ('coconut-oil', 'Coconut oil', 'नारियल का तेल', 4047, 'fat', 'plant', 5, '1 teaspoon', [], None, ('drop', '#f7f5ec')),
 ('ghee', 'Ghee', 'घी', 1003, 'fat', 'milk', 5, '1 teaspoon', [M], ('ghee', 1.0), ('drop', '#f6c945')),
 ('butter', 'Butter', 'मक्खन', 1145, 'fat', 'milk', 10, '2 teaspoons', [M], ('butter', 1.0), ('chunks', '#fbe08a')),
 ('sugar', 'Sugar', 'चीनी', 19335, 'other', 'plant', 5, '1 teaspoon', [], ('sugar', 1.0), ('seeds', '#ffffff')),
 ('jaggery', 'Brown sugar (like jaggery)', 'भूरी चीनी (गुड़ जैसी)', 19334, 'other', 'plant', 10, '1 piece', [], None, ('chunks', '#a8642a')),
 ('honey', 'Honey', 'शहद', 19296, 'other', 'plant', 7, '1 teaspoon', [], None, ('drop', '#e59a1c')),
 ('salt', 'Salt', 'नमक', 2047, 'other', 'plant', 1, '1 pinch', [], ('salt', 1.0), ('seeds', '#f7f7f7')),
 ('chocolate', 'Dark chocolate', 'डार्क चॉकलेट', 19904, 'other', 'plant', 20, '2 pieces', [M], None, ('slices', '#4a2a1c', '#2f1a11')),
 ('soy-sauce', 'Soy sauce', 'सोया सॉस', 16123, 'other', 'plant', 6, '1 teaspoon', [S, G], None, ('drop', '#3a1f16')),
 ('tea', 'Tea without milk and sugar', 'बिना दूध-चीनी की चाय', 14355, 'other', 'plant', 240, '1 cup', [], None, ('glass', '#b5651d')),
 ('coffee', 'Coffee without milk and sugar', 'बिना दूध-चीनी की कॉफ़ी', 14209, 'other', 'plant', 240, '1 cup', [], None, ('glass', '#3b2417')),
]

def main(path):
    db = sqlite3.connect(path)
    def entry(i):
        row = {int(n): a for n, a in db.execute('select nutrient_id, amount from nutrition where food_id in (?, ?)', (i, str(i).zfill(5)))}
        return {k: (sum(row.get(n, 0) for n in ids) if any(n in row for n in ids) else None) for k, ids in N.items()}
    def name(i): return db.execute('select long_desc from food where id in (?, ?)', (i, str(i).zfill(5))).fetchone()[0]
    foods, seen = [], set()
    for id_, en, hi, src, group, kind, g, words, has, buy, look in F:
        assert id_ not in seen, id_; seen.add(id_)
        if isinstance(src, dict):
            parts = [(entry(i), s) for i, s in src.items()]; v = {k: sum((p[k] or 0) * s for p, s in parts) for k in N}; frm = {str(i): s for i, s in src.items()}
        else: v, frm = entry(src), src
        assert v['kcal'] is not None and v['protein'] is not None, id_
        f = None
        if buy:
            item, x = buy
            f = 1 / (12 * g) if x == 'dozen' else 1 / 920 if x == 'litre' else (v['protein'] / entry(x)['protein'] if isinstance(x, int) and x > 1000 else x) / 1000
        r = lambda x: None if x is None else float(f'{x:.3g}')
        foods.append({'id': id_, 'name': {'en': en, 'hi': hi}, 'group': group, 'kind': kind, 'g': g, 'say': words, **({'has': has} if has else {}), **({'free': True} if id_ in FREE else {}), **({'buy': [buy[0], float(f'{f:.3g}')]} if f else {}), 'look': list(look), 'usda': frm, 'v': [r(v[k]) for k in N]})
    out = {'from': 'USDA National Nutrient Database for Standard Reference, Release 28', 'year': 2016, 'link': 'https://www.ars.usda.gov/northeast-area/beltsville-md-bhnrc/beltsville-human-nutrition-research-center/methods-and-application-of-food-composition-laboratory/mafcl-site-pages/sr11-sr28/', 'licence': 'public domain',
           'n': list(N), 'units': UNITS, 'foods': foods}
    head = json.dumps({k: v for k, v in out.items() if k != 'foods'}, ensure_ascii=False)[:-1]
    target = pathlib.Path(__file__).resolve().parents[2] / 'data/life/foods.json'
    target.write_text(head + ', "foods": [\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in foods) + '\n]}\n', encoding='utf-8')
    print(len(foods), 'foods', target.stat().st_size // 1024, 'KB'); return foods, name

if __name__ == '__main__':
    foods, name = main(sys.argv[1])
    if len(sys.argv) > 2:
        for x in foods: print(x['id'], '|', name(x['usda']) if isinstance(x['usda'], int) else x['usda'], '|', x['v'][0], x['v'][1], x.get('buy'))
