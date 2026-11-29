export interface TaxSplit {
  /** All amounts are in paise (integers) so nothing is lost to rounding. */
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
}

/**
 * Splits a GST-inclusive total into the taxable value and the tax. Within the seller's state the tax
 * is halved into CGST and SGST; for another state it is all IGST. The parts always add back to the total.
 */
export function splitInclusiveTax(totalRupees: number, ratePct: number, sameState: boolean): TaxSplit {
  const totalPaise = Math.round(totalRupees * 100);
  const taxablePaise = Math.round((totalPaise * 100) / (100 + ratePct));
  const taxPaise = totalPaise - taxablePaise;
  if (!sameState) return { taxablePaise, cgstPaise: 0, sgstPaise: 0, igstPaise: taxPaise };
  const cgstPaise = Math.floor(taxPaise / 2);
  return { taxablePaise, cgstPaise, sgstPaise: taxPaise - cgstPaise, igstPaise: 0 };
}
