// The words of a plain alert, and no others. A payment goes in for certain only when nothing of what the mail says about it is left over once the sum, the day, the names and these are taken out. What a footer says is not looked at (docs/decisions/266).
// Tricks and special cases can be told in a hundred thousand ways; what a bank says when somebody simply paid is said in a few hundred words. So this is a list of what is understood, and not of what is suspicious.
// Before a word is added: could it change who paid, how much, which way, when, or whether it happened at all? Then it does not belong here: limit, only, first, because, after, instead, on behalf, nominee, example, again, joint.
const W = (s: string) => s.trim().split(/\s+/);
export const PLAIN = new Set([
  ...W(`towards a an the this your you you've your's we we've us it is was were are be been has have had of on in at to from by for with via through using as and
    important sum trf standing instruction instructions inward remittance asked instalment account accounts acct ac a c card cards bank banking sb savings current checking classic personal retail visa mastercard rupay amex bobcard credit debit prepaid
    amount sum total payment payments transaction transactions txn trxn purchase transfer withdrawal deposit charge charges fee fees refund cashback interest salary payroll emi loan instalment gst incl including taxes annual membership
    debited credited spent paid charged used made sent received withdrawn withdrew deposited transferred added posted deducted recovered collected refunded arrived taken processed carried out completed done bought gone landed
    successfully successful success status type mode channel date time number no ref reference id utr rrn umrn umn ifsc value details detail info remarks narration particulars message memo note alert confirmation notification receipt
    upi vpa imps neft rtgs nach ecs ach pos atm netbanking online internet mobile direct cash terminal
    thank thanks regards warm greetings team customer cardmember cardholder member client valued sir madam dear hi hello namaskar wish would like inform informed writing confirm confirming that following below summary here
    beneficiary payee merchant recipient sender shop store where who name location city
    inr usd eur gbp rs rupees rupee dollar dollars pounds euro euros
    january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec monday tuesday wednesday thursday friday saturday sunday mon tue wed thu fri sat sun today am pm ist hrs
    quarter quarterly month monthly year linked autopay ending ends
    due minimum statement bill ready view attached enclosed generated new outstanding by will auto automatically renew subscription`),
  // Names of banks, which stand on the other side of a transfer, and of ways to pay.
  ...W(`hdfc icici sbi axis kotak mahindra yes idfc indusind federal rbl au pnb punjab national baroda canara union hsbc standard chartered american express citi chase wells fargo barclays lloyds natwest monzo starling revolut google apple samsung zelle bhim india ltd limited pvt inc llc llp
    given unique one make money wallet order pur fund mutual sip mandate sihub reg state wages rent`),
  ...W(`ihr ihre ihrem ihren ihrer sie dein deine deinem deiner du hast haben hat ist wurde wurden wir mit bei von vom an am auf für über der die das den dem ein eine einer einem es gab neue neuen und zur zum
    konto girokonto karte kreditkarte girocard debitkarte betrag summe datum uhr buchung buchungstag transaktionsdatum wertstellung umsatz umsatzwecker kontowecker umsatzart empfänger auftraggeber verwendungszweck transaktion transaktionscode zahlung lastschrift überweisung gutschrift gehalt
    bezahlt gezahlt gesendet erhalten abgebucht belastet belastetes gutgeschrieben eingegangen gebucht ausgeführt abgehoben ausgegeben gerade ihnen rente januar februar märz mai juni juli oktober dezember geldautomaten geldautomat zahlungsausgang zahlungseingang geldeingang endziffern endet endend erfolgreich`),
  ...W(`vous avez votre vos un une le la les de du des et a à au aux été en sur par avec chez pour carte compte paiement achat virement prélèvement retrait distributeur montant date effectué effectuée débité débitée crédité reçu reçue terminant se janvier février mars avril juin juillet août septembre octobre novembre décembre libellé référence`),
  ...W(`has ha han hemos tu su un una el la los de del en con por y se recibo enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre compra pago cargo cargado tarjeta cuenta importe fecha concepto terminada realizado realizada recibido nómina ingreso abonado abonada transferencia cajero retirada`),
  ...W(`je uw van naar op met een het de er is bij en door rekening betaalrekening betaalpas betaling bedrag datum afgeschreven bijgeschreven betaald ontvangen overgeboekt eindigend omschrijving factuur januari februari maart mei juni juli augustus oktober december`),
]);
