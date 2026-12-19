export default function Logo(){return <header aria-label="تارتن: طلوعی تازه">
  <svg viewBox="0 0 506 103" aria-hidden="true">
    <defs>
      <filter id="wear" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".38 .55" numOctaves="3" seed="8"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="6" intercept="-1.38"/><feFuncG type="linear" slope="6" intercept="-1.38"/><feFuncB type="linear" slope="6" intercept="-1.38"/></feComponentTransfer></filter>
      <mask id="grain"><rect width="506" height="103" fill="white" opacity=".84"/><rect width="506" height="103" fill="white" filter="url(#wear)" opacity=".47"/></mask>
      <path id="T" d="M0 0H83L76 21H54V100H27V21H0Z"/>
      <path id="A" d="M0 100L30 0H62L92 100H64L46 28L35 71H51L56 91H30L28 100Z"/>
    </defs>
    <g mask="url(#grain)"><g transform="translate(19 1) skewX(-10)" fill="#fffdf5" fillRule="evenodd">
      <use href="#T"/><use href="#A" x="57"/>
      <path d="M152 100V0H216L231 15V53L217 67L238 100H207L181 54H201L205 50V25L201 21H178V100Z"/>
      <use href="#T" x="236"/><use href="#A" x="293"/>
      <path d="M388 100V0H414L445 54V0H470V100H444L413 47V100Z"/>
    </g></g>
  </svg>
  <div className="subtitle"><i/>طلوعی تازه<i/></div>
</header>}
