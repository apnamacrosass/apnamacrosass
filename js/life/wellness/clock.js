// A small clock in a worker of its own: browsers slow the clocks of hidden pages down, and a break should not come a minute late.
setInterval(() => postMessage(0), 500);
