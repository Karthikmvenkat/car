import { extractVehicleDetails, extractVariantUrls, parseSpecRows, variantPageUrl } from '../src/modules/configurator/discovery/vehicle-details-lookup';

const html = `
<section>
  <h3 id="Engine"><span>Engine &amp; Transmission</span></h3>
  <table><tbody>
    <tr><td class=""><span>Engine Type</span></td><td><span>1.5L CRDi VGT</span></td></tr>
    <tr><td class=""><span>Displacement</span></td><td><span>1493 cc</span></td></tr>
    <tr><td class=""><span>Turbo Charger</span></td><td><i class="icon-check"></i></td></tr>
  </tbody></table>
  <h3 id="Dimensions"><span>Dimensions &amp; Capacity</span></h3>
  <table><tbody>
    <tr><td class=""><span>Length</span></td><td><span>3995 mm</span></td></tr>
    <tr><td class=""><span>Reported Ground Clearance (Unladen)</span></td><td><span>205 mm</span></td></tr>
    <tr><td class=""><span>Seating Capacity</span></td><td><span>5</span></td></tr>
  </tbody></table>
  <h3 id="Safety"><span>Safety</span></h3>
  <table><tbody>
    <tr><td class="notfeature"><span>Anti-lock Braking System (ABS)</span></td><td><i class="icon-check"></i></td></tr>
    <tr><td class="notfeature"><span>Electronic Brakeforce Distribution (EBD)</span></td><td><i class="icon-deletearrow"></i></td></tr>
    <tr><td class=""><span>No. of Airbags</span></td><td><span>6</span></td></tr>
  </tbody></table>
  <h3 id="Exterior"><span>Exterior</span></h3>
  <table><tbody>
    <tr><td class=""><span>Sunroof</span></td><td><span>Single Pane</span></td></tr>
    <tr><td class="notfeature"><span>Roof Rails</span></td><td><i class="icon-check"></i></td></tr>
    <tr><td class=""><span>Wheels Type</span></td><td><span>Alloy</span></td></tr>
  </tbody></table>
  <h3 id="Entertainment"><span>Entertainment &amp; Communication</span></h3>
  <table><tbody>
    <tr><td class="notfeature"><span>Android Auto</span></td><td><i class="icon-check"></i></td></tr>
    <tr><td class=""><span>Touchscreen Size</span></td><td><span>10.25 inch</span></td></tr>
  </tbody></table>
</section>`;

describe('Vehicle details lookup parsing', () => {
  it('reads labelled rows and checkbox states', () => {
    const rows = parseSpecRows(html);
    expect(rows).toContainEqual({ section: 'Safety', label: 'Anti-lock Braking System (ABS)', value: '', present: true });
    expect(rows).toContainEqual({ section: 'Safety', label: 'Electronic Brakeforce Distribution (EBD)', value: '', present: false });
    expect(rows.find((row) => row.label === 'Reported Ground Clearance (Unladen)')?.value).toBe('205 mm');
  });

  it('maps specs into the wizard field keys', () => {
    const { specifications } = extractVehicleDetails(html);
    expect(specifications).toMatchObject({
      engineType: '1.5L CRDi VGT',
      engineCapacity: '1493 cc',
      induction: 'Turbocharged',
      length: '3995 mm',
      groundClearance: '205 mm',
      seatingCapacity: '5',
      airbags: '6',
      abs: 'Yes',
      ebd: 'No',
      infotainment: '10.25 inch touchscreen',
    });
  });

  it('turns included equipment into known feature names and ignores absent rows', () => {
    const { features } = extractVehicleDetails(html);
    expect(features).toEqual(expect.arrayContaining([
      'ABS', 'Airbags', 'Sunroof', 'Roof Rails', 'Alloy Wheels', 'Android Auto', 'Touchscreen Infotainment',
    ]));
    expect(features).not.toContain('EBD');
  });

  it('builds exact variant URLs without repeating the model name', () => {
    expect(variantPageUrl('Kia', 'Sonet', 'Sonet HTE (O)')).toBe(
      'https://www.cardekho.com/overview/Kia_Sonet/Kia_Sonet_HTE_(O).htm',
    );
  });

  it('reads variant URLs from JSON-LD', () => {
    const structured = `<script type="application/ld+json">${JSON.stringify({
      '@type': 'Product',
      name: 'Kia Sonet',
      hasVariant: [
        { '@type': 'Product', name: 'Kia Sonet HTE', url: 'https://www.cardekho.com/overview/Kia_Sonet/Kia_Sonet_HTE.htm' },
        { '@type': 'Product', name: 'Kia Sonet HTX Diesel', url: 'https://www.cardekho.com/overview/Kia_Sonet/Kia_Sonet_HTX_Diesel.htm' },
      ],
    })}</script>`;
    const urls = extractVariantUrls(structured);
    expect(urls.get('kia sonet hte')).toBe('https://www.cardekho.com/overview/Kia_Sonet/Kia_Sonet_HTE.htm');
    expect(urls.get('kia sonet htx diesel')).toContain('HTX_Diesel');
  });
});
