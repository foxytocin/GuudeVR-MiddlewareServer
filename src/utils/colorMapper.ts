export default function colorMapper(name: string) {
    const firstChar = name.charAt(0).toLowerCase();

    if ('abc'.includes(firstChar)) {
        return '#272fa3'; // Blau
    } else if ('def'.includes(firstChar)) {
        return '#c21b1b'; // Rot
    } else if ('ghij'.includes(firstChar)) {
        return '#1b801b'; // Grün
    } else if ('klmn'.includes(firstChar)) {
        return '#5b1694'; // Lila
    } else if ('opqr'.includes(firstChar)) {
        return '#c46923'; // Orange
    } else if ('stuv'.includes(firstChar)) {
        return '#a1981f'; // Orange
    } else if ('wxyz'.includes(firstChar)) {
        return '#80127e'; // Beere
    } else if ('0123456789'.includes(firstChar)) {
        return '#000000'; // Schwarz
    } else {
        return '#808080'; // Grau
    }
}
