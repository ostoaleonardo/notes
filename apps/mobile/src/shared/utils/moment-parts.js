export const momentParts = (date) => [
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getDay(),
    date.getMilliseconds(),
    0 - Math.round(date.getTimezoneOffset())
]
