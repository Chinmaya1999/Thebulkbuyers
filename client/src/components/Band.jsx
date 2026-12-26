// Coloured page head with a very large title.
export default function Band({ colour = 'blue', title, lead, children, aside }) {
  return <section className={'band ' + colour}><div><h1>{title}</h1>{lead && <p>{lead}</p>}{children}</div>{aside}</section>;
}
