// Finds the known name that looks most like a misspelt one.
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
export function nearest(name, pool) {
  const low = name.toLowerCase(); let best = null, least = name.length < 3 ? 0.5 : name.length < 5 ? 1.5 : name.length < 9 ? 2.5 : 3.5;
  for (const other of pool) {
    if (other === name || Math.abs(other.length - name.length) > 3) continue; const o = other.toLowerCase();
    const d = o === low ? 0.1 : o.replace(/_/g, '') === low.replace(/_/g, '') ? 0.2 : distance(low, o) + (o[0] === low[0] ? 0 : 0.4);
    if (d < least || (d === least && best && other.length > best.length)) { least = d; best = other; } // a letter was rather forgotten than typed too much
  }
  return best;
}

// Names that exist on a real board, but not here: pattern, what they belong to, what to do instead.
const REAL = [
  [/^(PORT|DDR|PIN)[A-L]$|^(TCCR|TCNT|OCR|ICR|TIMSK|TIFR)\d[ABC]?$|^(ADMUX|ADCSR[AB]|ADC[LHW]|SREG|EICRA|EIMSK|PCICR|PCMSK\d|SP[CSD]R|U[BD]RR?\d|UCSR\d[ABC]|MCUCR|WDTCSR|GPIO)$/, 'the registers of the chip', 'Use pinMode(), digitalWrite(), digitalRead() and analogRead().'],
  [/^ISR$|_vect$|^hw_timer_t$|^timer(Begin|End|Start|Stop|Restart|Write|Read|Alarm|Attach|Detach)\w*$/, 'the timers of the chip', 'Compare times with millis(), or use a Ticker on the ESP32.'],
  [/^[xuv]l?(Task|Queue|Semaphore|Timer|EventGroup)\w+$|^(Task|Queue|Semaphore|Timer|EventGroup)\w*_t$|^port\w*(MUX|CRITICAL)\w*$/, 'the tasks of FreeRTOS', 'Do the work in loop() and compare times with millis().'],
  [/^esp_(deep_|light_)?sleep|^ESP_SLEEP|^(set_)?sleep_|^SLEEP_MODE|^LowPower$/, 'the sleep modes', 'Use delay() to wait.'],
  [/^(configTime|configTzTime|getLocalTime|time_t|localtime(_r)?|gmtime|mktime|strftime)$/, 'the date and time from the internet', 'Count the seconds with millis().'],
];
export function elsewhere(name, what) {
  const r = REAL.find(([p]) => p.test(name)) ?? (what === 'type' && name === 'tm' ? REAL.at(-1) : null);
  return r ? `“${name}” belongs to ${r[1]}, which this simulator does not have. ${r[2]}` : '';
}
