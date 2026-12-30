export const FORMAT_TOKEN_GROUPS = [
    { key: 'year', tokens: ['YYYY', 'YY', 'y'] },
    { key: 'month', tokens: ['M', 'MM', 'MMM', 'MMMM', 'Mo', 'Q', 'Qo'] },
    { key: 'day', tokens: ['D', 'DD', 'Do', 'DDD', 'DDDD'] },
    { key: 'weekday', tokens: ['d', 'dd', 'ddd', 'dddd', 'E', 'e'] },
    { key: 'week', tokens: ['w', 'ww', 'wo', 'W', 'WW', 'gggg', 'GGGG'] },
    {
        key: 'time',
        tokens: ['H', 'HH', 'h', 'hh', 'm', 'mm', 's', 'ss', 'SSS', 'A', 'a', 'Z', 'ZZ', 'X', 'x']
    },
    { key: 'era', tokens: ['N', 'NNNN', 'yo'] },
    { key: 'long', tokens: ['L', 'LL', 'LLL', 'LLLL', 'LT', 'LTS'] }
]
