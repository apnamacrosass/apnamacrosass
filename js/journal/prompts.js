// What the telephone asks. Short questions, one thing at a time; every fourth one in Hinglish.
const ASK = `What did you see today that nobody else noticed?
Which five minutes of today would you like to live again?
Who made your day easier, and does that person know it?
Aaj kis baat par sabse zyada hansi aayi?
What did you put off today? What is the smallest first step?
What would you tell yourself one year ago?
Write down one worry. What is the worst that can really happen?
Aisa kya hai jo tum roz karte ho, par jiski kabhi tareef nahi hui?
Which smell takes you back to your childhood? Where are you then?
What did you learn today, in one sentence?
Which conversation is still in your head? What did you not say?
Agar kal chhutti hoti, to din kaise shuru karte?
Describe the room you are in as if a stranger had to paint it.
What do you do well that you never talk about?
Who would you like to thank, and for what exactly?
Aaj kisne tumhari madad ki, bina kahe?
What are you waiting for? What can you do while you wait?
Which rule do you follow that nobody ever explained to you?
What did you spend money on this week that was worth it?
Woh kaunsi cheez hai jo tum seekhna chahte ho, par taalte rehte ho?
Name three sounds you can hear right now. What do they tell you?
What was hard today? What made it a little easier?
Which meal would you cook for the person you miss most?
Bachpan ki kaunsi galli aaj bhi yaad hai? Wahan kya tha?
What would you do first if you were not afraid of failing?
Which advice did you get that turned out to be wrong?
What did your body tell you today? Did you listen?
Kis insaan se maafi maangni baaki hai? Kya kahoge?
Write a letter to someone who will read it in ten years.
Which small thing at home needs repair? Why is it still broken?
What do people often misunderstand about you?
Is mahine ka sabse achha faisla kaunsa tha?
What did you once want badly and do not need any more?
When did you last do something for the first time?
Which song fits today, and which line of it?
Agar ek din ke liye gaayab ho sakte, to kahan jaate?
What are you proud of that has no certificate?
What would a good ordinary day look like, hour by hour?
Which habit would you hand to a friend, and which one would you hide?
Raat ko neend se pehle sabse pehle kaunsa khayal aata hai?
Who taught you how to work? What did that person do differently?
What did you say yes to, although you meant no?
Describe a stranger you saw today. Where was that person going?
Ghar ki kis cheez ko dekhkar tumhe sukoon milta hai?
What is the kindest thing anyone ever did for you?
Which question do you hope nobody asks you?
What will still matter about this week in five years?
Tumhare hisaab se achha dost kya karta hai?
What did you give up, and what did you get for it?
Write down a dream you remember, even if only one picture is left.
What would you teach a child in one afternoon?
Aaj ka din ek film hota, to uska naam kya hota?
Which place would you like to see again before everything there changes?
What do you know now that no book told you?
What makes you angry quickly? What is under the anger?
Kal subah uthkar pehla kaam kya karoge, aur kyun?
What are three good things about the place where you live?
Who are you when nobody is watching?
Which promise to yourself did you keep this year?
Aakhri baar kab kisi ko chithi likhi thi? Aaj kisko likhoge?`.split('\n');
let order = [];
export const COUNT = ASK.length;
export function ask() { if (!order.length) { order = ASK.map((_, i) => i); for (let i = order.length - 1; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } } return ASK[order.pop()]; }
