import { process_payment } from '../../src/purchase'; // Adjust the path
// const instance = require('../path/to/instance'); // Mock the instance
import cybersourceRestApi from 'cybersource-rest-client';


// jest.mock('../path/to/instance', () => ({
//   createPayment: jest.fn(),
// }));

describe('process_payment', () => {
  it('should construct the correct requestObj and call instance.createPayment', async () => {
    const res = {};
    const pin = '';
    const merchant = {
      id: 100976,
      merchant_id: '4283ca20-f05e-11ef-8872-4fc61c8aa1ec',
      merchant_code: '000000020367306',
      provisioner_id: '762e55e0-a29f-11eb-bf92-653a08269d89',
      payment_provider_id: 826,
      callback_provider_id: 0,
      contact_id: null,
      password: 'F1A9C77837865E0A',
      merchant_name: 'Cyber Source Micro Service',
      terminal_id: '12345678',
      address: 'TBA',
      callback_url: '',
      callback_headers: {},
      merchant_location: 'Lounge unicre                         PT',
      algorithm: 'AES',
      merchant_key: '339533EB8BDCD5C000C0AAADAB789880',
      is_provisioner: true,
      active: true,
      payment_meta: {
        api_key: '576b713a-6ada-457a-97b5-6f15a78e6f82',
        src_mid: 'wizzitcptest2',
        shared_secret: 'BIyKuDTuEQbE+3peSbOFQUvaVDT6Th5aOH0fLBVD4YA=',
        aid: 'A0000000031010',
        bin_id: '480018',
        pan_id: '9479',
      },
      currency_merchant_id: '',
      currency_code: '0978',
      country_code: '0710',
      error: false,
      reason: '',
    };
    const tlv = {
      '57': '4800184131849479D27112010000037599995F',
      '82': '0060',
      '94': '18010100',
      '95': '0000000000',
      '9F66': '26804000',
      '9F33': '0060C0',
      '9F39': '07',
      '9F02': '000000000080',
      '9F03': '000000000000',
      '9F22': '00',
      '9F5B': '00000000000000000000',
      '9F1B': '00000000',
      '9F1A': '0724',
      '9F5C': '0000000000000080',
      '9C': '00',
      '5F2A': '0978',
      '5F36': '02',
      '9A': '250414',
      '9F37': '372AE132',
      '9F4E': '57495A5A4954706179202020202020202020202020204A6F68616E6E657362757267204754205A41',
      '9F35': '21',
      '9F45': '0000',
      '9F4C': '0000000000000000',
      '9F34': '1F0302',
      '9F21': '113137',
      '9F15': '5600',
      '9F06': 'A0000000031010000000000000000000',
      '9F36': '0172',
      '9F26': '2CF13BDAF565FC6B',
      '9F10': '1F426332A0000000001003027300000000400000000000000000000000000000',
      '9F6C': '0080',
      '9F6E': '23880080',
      '9F27': '80',
      '5F28': '0724',
      '9F07': 'C080',
      '9F19': '040010030273',
      '5F34': '00',
      '9F24': '5630303130303135383138333534373331303536313331303035333633',
    };
    const paymentLog = {
      error: false,
      reason: '',
      payment_tx_log_id: '0e01f8e0-1925-11f0-a6f1-cf24de4399b8',
      payment_tx_type_id: 0,
      stan: '000131',
      rrn: 'fac458e241984b8ea53bc283526a7c52',
    };
    const emvMetaData = {};

    const expectedRequestObj = {
      orderInformation: {
        amountDetails: {
          currency: 'EUR',
          totalAmount: '0.80',
        },
      },
      paymentInformation: {
        card: {
          type: '001',
        },
        reconciliationId: 'fac458e241984b8ea53bc283526a7c52',
      },
      merchantInformation: {
        transactionLocalDateTime: '20250414093141',
      },
      processingInformation: {
        capture: true,
        commerceIndicator: 'retail',
      },
      pointOfSaleInformation: {
        emv: {
          tags: '820200608407A0000000031010950500000000009F33030060C09F02060000000000809F03060000000000009F1A0207249C01005F2A0209789A032504149F3704372AE1329F3501219F34031F03029F360201729F26082CF13BDAF565FC6B9F10201F426332A00000000010030273000000004000000000000000000000000000009F6E04238800809F2701805F340100',
          cardSequenceNumber: '00',
        },
        catLevel: 6,
        entryMode: 'contactless',
        trackData: ';480018******9479',
        terminalId: '14013168',
        terminalCapability: 5,
        terminalPinCapability: 9,
      },
      clientReferenceInformation: {
        code: 'fac458e241984b8ea53bc283526a7c52',
        partner: {
          thirdPartyCertificationNumber: 'wizun8820253',
        },
        transactionId: 'C23F7DC184B7',
      },
    };

    await process_payment(res, pin, merchant, tlv, paymentLog, emvMetaData);

    expect(res.status).toBe(200);
    var instance = new cybersourceRestApi.PaymentsApi()
    expect(instance.createPayment).toHaveBeenCalledWith(
      expectedRequestObj,
      expect.any(Function)
    );
  });
});