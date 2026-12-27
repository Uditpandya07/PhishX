/* Prints one part of a page. The file gets a proper name when it is saved as a PDF. */
export function printAs(name) {
  const old = document.title, back = () => { document.title = old; removeEventListener('afterprint', back); }; document.title = name; addEventListener('afterprint', back); window.print(); setTimeout(back, 60000);
}
