const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');
const xml2js = require('xml2js'); // To parse XML response
const dotenv = require('dotenv'); // Load environment variables

// Load environment variables
dotenv.config();

const app = express();
app.use(bodyParser.json());
const cors = require('cors');

// CORS configuration
app.use(cors({
  origin: 'http://localhost:4200', 
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Accept', 'Authorization']
}));

// The actual service endpoint for the SOAP call
const SERVICE_URL = process.env.SAP_SERVICE_URL
// Use your SAP credentials
const SAP_USER = process.env.SAP_USER ;
const SAP_PASS = process.env.SAP_PASS ;
// SAP OData service access url
const SAP_ODATA_URL = process.env.SAP_ODATA_URL;

// Create base64 encoded credentials
const auth = Buffer.from(`${SAP_USER}:${SAP_PASS}`).toString('base64');

app.post('/auth', async (req, res) => {
  const { I_CUSTOMER_ID, I_PASSWORD } = req.body;

  // Validate input
  if (!I_CUSTOMER_ID || !I_PASSWORD) {
    return res.status(400).json({ error: 'Missing required fields: I_CUSTOMER_ID and I_PASSWORD are required' });
  }

  // Construct the SOAP XML request body
  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
    <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
      <soapenv:Header/>
      <soapenv:Body>
        <urn:ZMK_FM_CUST_LOGIN>
          <I_CUSTOMER_ID>${I_CUSTOMER_ID}</I_CUSTOMER_ID>
          <I_PASSWORD>${I_PASSWORD}</I_PASSWORD>
        </urn:ZMK_FM_CUST_LOGIN>
      </soapenv:Body>
    </soapenv:Envelope>`;

  try {
    //console.log('Attempting to send SOAP request to SAP...');
    //console.log('Service URL:', SERVICE_URL);

    const response = await axios.post(SERVICE_URL, xmlBody, {
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'text/xml;charset=UTF-8',
        'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_LOGIN_RFC'
      }
    });

    //console.log('SOAP call successful');

    // Parse the XML response
    xml2js.parseString(response.data, (err, result) => {
      if (err) {
        console.error('Error parsing XML:', err);
        return res.status(500).json({ success: false, message: 'Error parsing response' });
      }

      //console.log('Parsed XML structure:', JSON.stringify(result, null, 2));

      try {
        // Access E_VALID from the nested structure, accounting for arrays
        const eValid = result['soap-env:Envelope']['soap-env:Body'][0]['n0:ZMK_FM_CUST_LOGINResponse'][0].E_VALID[0];
        
        if (eValid === 'S') {
          res.json({ success: true, message: 'Authentication successful' });
        } else {
          res.json({ success: false, message: 'Authentication failed' });
        }
      } catch (error) {
        console.error('Error accessing E_VALID in parsed XML:', error);
        res.status(500).json({ success: false, message: 'Error processing response' });
      }
    });

  } catch (err) {
    console.error('Error during SOAP call:', err.message);

    if (err.response) {
       console.error('Error response data:', err.response.data);
       console.error('Error response status:', err.response.status);
       console.error('Error response headers:', err.response.headers);

       // Attempt to parse potential SOAP fault in error response
       xml2js.parseString(err.response.data, { explicitArray: false, ignoreAttrs: true }, (parseErr, parseResult) => {
         if (parseErr) {
           console.error('Could not parse error response as XML:', parseErr);
           return res.status(err.response.status || 500).json({
             error: 'SOAP request failed',
             message: err.message,
             details: err.response.data.toString()
           });
         }

         try {
           const fault = parseResult['soap-env:Envelope']["soap-env:Body"]['soap-env:Fault'];
           if (fault) {
             return res.status(err.response.status || 500).json({
               error: 'SOAP Fault',
               message: fault.faultstring || 'Unknown SOAP fault',
               details: fault
             });
           }
         } catch (faultParseError) {
            console.error('Error extracting fault from parsed error XML:', faultParseError);
         }

         return res.status(err.response.status || 500).json({
           error: 'SOAP request failed',
           message: `HTTP status ${err.response.status}: ${err.response.statusText}`,
           details: err.response.data.toString()
         });
       });

    } else if (err.request) {
      console.error('No response received:', err.request);
      return res.status(500).json({
        error: 'No response from SAP service',
        message: err.message,
        details: err.request
      });
    } else {
      console.error('Error setting up request:', err.message);
      return res.status(500).json({
        error: 'Request setup error',
        message: err.message
      });
    }
  }
});


// Add this after your existing /auth endpoint

// Inquiry Data endpoint
app.post('/api/inquiry-data', async (req, res) => {
  const { customerId } = req.body;
  if (!customerId) return res.status(400).json({ error: 'Missing Customer ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_INQUIRY_DATA>
        <I_CUSTOMER_ID>${customerId}</I_CUSTOMER_ID>
        <ET_INQUIRY></ET_INQUIRY>
      </urn:ZMK_FM_INQUIRY_DATA>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_inquiry_data_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_INQUIRY_DATA_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope && envelope['soap-env:Body'];
        const responseTag = body && body[0] && body[0]['n0:ZMK_FM_INQUIRY_DATAResponse'];
        const inquiryList = responseTag && responseTag[0] && responseTag[0].ET_INQUIRY;
        const items = inquiryList && inquiryList[0] && inquiryList[0].item;

        if (!items || !Array.isArray(items)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = items.map(inq => ({
          inquiryNumber: inq.VBELN && inq.VBELN[0],
          documentDate: inq.AUDAT && inq.AUDAT[0],
          customerName: inq.NAME1 && inq.NAME1[0],
          materialNumber: inq.MATNR && inq.MATNR[0],
          targetQuantity: inq.KWMENG && inq.KWMENG[0],
          reqDeliveryDate: inq.VDATU && inq.VDATU[0],
          materialAvailableDate: inq.FMBDAT && inq.FMBDAT[0],
          netValue: inq.NETWR && inq.NETWR[0],
        
        }));

        res.json({ success: true, message: 'Inquiries retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing data' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


//sales order data endpoint
// Sales Order Data endpoint
app.post('/api/sales-order-data', async (req, res) => {
  const { customerId } = req.body;
  if (!customerId) return res.status(400).json({ error: 'Missing Customer ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_SALES_ORDER>
        <I_CUSTOMER_ID>${customerId}</I_CUSTOMER_ID>
        <ET_SALES_DATA></ET_SALES_DATA>
      </urn:ZMK_FM_SALES_ORDER>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_sales_order_data_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_SALES_ORDER_DATA_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope && envelope['soap-env:Body'];
        const responseTag = body && body[0] && body[0]['n0:ZMK_FM_SALES_ORDERResponse'];
        const orderList = responseTag && responseTag[0] && responseTag[0].ET_SALES_DATA;
        const items = orderList && orderList[0] && orderList[0].item;

        if (!items || !Array.isArray(items)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = items.map(order => ({
          vbeln: order.VBELN && order.VBELN[0],
          audat: order.AUDAT && order.AUDAT[0],
          auart: order.AUART && order.AUART[0],
          vkorg: order.VKORG && order.VKORG[0],
          vdatu: order.VDATU && order.VDATU[0],
          bname: order.BNAME && order.BNAME[0],
          kunnr: order.KUNNR && order.KUNNR[0],
          aufnr: order.AUFNR && order.AUFNR[0],
          matnr: order.MATNR && order.MATNR[0],
          arktx: order.ARKTX && order.ARKTX[0],
          netwr: order.NETWR && order.NETWR[0],
          kwmeng: order.KWMENG && order.KWMENG[0]
        }));

        res.json({ success: true, message: 'Sales orders retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing data' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


// Deliveries List Data endpoint
app.post('/api/deliveries-list', async (req, res) => {
  const { customerId } = req.body;
  if (!customerId) return res.status(400).json({ error: 'Missing Customer ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_DELIVERIES_LIST>
        <I_CUSTOMER_ID>${customerId}</I_CUSTOMER_ID>
        <ET_DELIVERIES></ET_DELIVERIES>
      </urn:ZMK_FM_DELIVERIES_LIST>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_deliveries_list_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_DELIVERIES_LIST_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope?.['soap-env:Body']?.[0];
        const responseTag = body?.['n0:ZMK_FM_DELIVERIES_LISTResponse']?.[0];
        const deliveryList = responseTag?.ET_DELIVERIES?.[0]?.item;

        if (!Array.isArray(deliveryList)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = deliveryList.map(delivery => ({
          vbeln: delivery.VBELN && delivery.VBELN[0],
          lfdat: delivery.LFDAT && delivery.LFDAT[0],
          vkorg: delivery.VKORG && delivery.VKORG[0],
          kunnr: delivery.KUNNR && delivery.KUNNR[0],
          ernam: delivery.ERNAM && delivery.ERNAM[0],
          wadat: delivery.WADAT && delivery.WADAT[0],
          matnr: delivery.MATNR && delivery.MATNR[0],
          lfimg: delivery.LFIMG && delivery.LFIMG[0],
          vrkme: delivery.VRKME && delivery.VRKME[0],
          vgbel: delivery.VGBEL && delivery.VGBEL[0]
        }));
        

        res.json({ success: true, message: 'Deliveries retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing delivery data' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


// Debit Memo Data endpoint
app.post('/api/debit-memo-data', async (req, res) => {
  const { customerId } = req.body;
  if (!customerId) return res.status(400).json({ error: 'Missing Customer ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_DEBIT_MEMO>
        <I_CUSTOMER_ID>${customerId}</I_CUSTOMER_ID>
        <ET_DEBIT_MEMO></ET_DEBIT_MEMO>
      </urn:ZMK_FM_DEBIT_MEMO>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_debit_memo_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_DEBIT_MEMO_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope?.['soap-env:Body'];
        const responseTag = body?.[0]?.['n0:ZMK_FM_DEBIT_MEMOResponse'];
        const memoList = responseTag?.[0]?.ET_DEBIT_MEMO;
        const items = memoList?.[0]?.item;

        if (!items || !Array.isArray(items)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = items.map(memo => ({
          vbeln: memo.VBELN && memo.VBELN[0],
          fkart: memo.FKART && memo.FKART[0],
          fkdat: memo.FKDAT && memo.FKDAT[0],
          netwr: memo.NETWR && memo.NETWR[0],
          waerk: memo.WAERK && memo.WAERK[0],
          kunag: memo.KUNAG && memo.KUNAG[0],
          matnr: memo.MATNR && memo.MATNR[0],
          arktx: memo.ARKTX && memo.ARKTX[0],
          fkimg: memo.FKIMG && memo.FKIMG[0],
          vrkme: memo.VRKME && memo.VRKME[0],
          vbelv: memo.VBELV && memo.VBELV[0],
          vgbel: memo.VGBEL && memo.VGBEL[0]
        }));

        res.json({ success: true, message: 'Debit memos retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing data' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


app.post('/api/credit-memo-data', async (req, res) => {
  const { customerId } = req.body;
  if (!customerId) return res.status(400).json({ error: 'Missing Customer ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_CREDIT_MEMO>
        <I_CUSTOMER_ID>${customerId}</I_CUSTOMER_ID>
        <ET_CREDIT_MEMO></ET_CREDIT_MEMO>
      </urn:ZMK_FM_CREDIT_MEMO>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_credit_memo_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_CREDIT_MEMO_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope?.['soap-env:Body'];
        const responseTag = body?.[0]?.['n0:ZMK_FM_CREDIT_MEMOResponse'];
        const memoList = responseTag?.[0]?.ET_CREDIT_MEMO;
        const items = memoList?.[0]?.item;

        if (!items || !Array.isArray(items)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = items.map(memo => ({
          vbeln: memo.VBELN && memo.VBELN[0],
          fkart: memo.FKART && memo.FKART[0],
          fkdat: memo.FKDAT && memo.FKDAT[0],
          netwr: memo.NETWR && memo.NETWR[0],
          waerk: memo.WAERK && memo.WAERK[0],
          kunag: memo.KUNAG && memo.KUNAG[0],
          matnr: memo.MATNR && memo.MATNR[0],
          arktx: memo.ARKTX && memo.ARKTX[0],
          fkimg: memo.FKIMG && memo.FKIMG[0],
          vrkme: memo.VRKME && memo.VRKME[0],
          vbelv: memo.VBELV && memo.VBELV[0],
          vgbel: memo.VGBEL && memo.VGBEL[0]
        }));

        res.json({ success: true, message: 'Credit memos retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing data' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


app.post('/api/payments-aging-data', async (req, res) => {
  const { customerId } = req.body;
  if (!customerId) return res.status(400).json({ error: 'Missing Customer ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_PAYMENTS_AGING>
        <I_CUSTOMER_ID>${customerId}</I_CUSTOMER_ID>
        <ET_PAYMENTS_AGING></ET_PAYMENTS_AGING>
      </urn:ZMK_FM_PAYMENTS_AGING>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_payments_aging_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_PAYMENTS_AGING_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope?.['soap-env:Body'];
        const responseTag = body?.[0]?.['n0:ZMK_FM_PAYMENTS_AGINGResponse'];
        const list = responseTag?.[0]?.ET_PAYMENTS_AGING;
        const items = list?.[0]?.item;

        if (!items || !Array.isArray(items)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = items.map(entry => {
          return {
            vbeln: entry.VBELN && entry.VBELN[0],
            bukrs: entry.BUKRS && entry.BUKRS[0],
            gjahr: entry.GJAHR && entry.GJAHR[0],
            kunnr: entry.KUNNR && entry.KUNNR[0],
            name1: entry.NAME1 && entry.NAME1[0],
            netwr: entry.NETWR && entry.NETWR[0],
            waers: entry.WAERS && entry.WAERS[0],
            fkdat: entry.FKDAT && entry.FKDAT[0],
            aging: entry.AGING && parseInt(entry.AGING[0], 10)
          };
        });

        res.json({ success: true, message: 'Payments and aging data retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing data' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


app.post('/api/profile', async (req, res) => {
  const { customerId } = req.body;
  if (!customerId) return res.status(400).json({ error: 'Missing Customer ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_PROFILE>
        <I_CUSTOMER_ID>${customerId}</I_CUSTOMER_ID>
        <ET_PROFILE></ET_PROFILE>
      </urn:ZMK_FM_PROFILE>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_profile_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_PROFILE_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope?.['soap-env:Body'];
        const responseTag = body?.[0]?.['n0:ZMK_FM_PROFILEResponse'];
        const profileList = responseTag?.[0]?.ET_PROFILE;
        const items = profileList?.[0]?.item;

        if (!items || !Array.isArray(items)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = items.map(profile => ({
          kunnr: profile.KUNNR && profile.KUNNR[0],    // Customer Number
          name1: profile.NAME1 && profile.NAME1[0],    // Customer Name
          ort01: profile.ORT01 && profile.ORT01[0],    // City
          pstlz: profile.PSTLZ && profile.PSTLZ[0],    // Postal Code
          regio: profile.REGIO && profile.REGIO[0],    // Region
          stras: profile.STRAS && profile.STRAS[0],    // Street Address
          telf1: profile.TELF1 && profile.TELF1[0]     // Telephone Number
        }));

        res.json({ success: true, message: 'Customer profile retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing data' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


app.post('/api/invoice', async (req, res) => {
  const { customerId } = req.body;
  if (!customerId) return res.status(400).json({ error: 'Missing Customer ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_INVOICE_DATA>
        <I_CUSTOMER_ID>${customerId}</I_CUSTOMER_ID>
        <ET_INVOICE></ET_INVOICE>
      </urn:ZMK_FM_INVOICE_DATA>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_invoice_data_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_INVOICE_DATA_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope?.['soap-env:Body'];
        const responseTag = body?.[0]?.['n0:ZMK_FM_INVOICE_DATAResponse'];
        const invoiceList = responseTag?.[0]?.ET_INVOICE;
        const items = invoiceList?.[0]?.item;

        if (!items || !Array.isArray(items)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = items.map(invoice => ({
          vbeln:  invoice.VBELN && invoice.VBELN[0],    // Billing Doc
          vkorg:  invoice.VKORG && invoice.VKORG[0],    // Sales Org
          kunag:  invoice.KUNAG && invoice.KUNAG[0],    // Sold-To Party
          kunrg:  invoice.KUNRG && invoice.KUNRG[0],    // Payer
          fkdat:  invoice.FKDAT && invoice.FKDAT[0],    // Billing Date
          waerk:  invoice.WAERK && invoice.WAERK[0],    // Currency
          netwr:  invoice.NETWR && invoice.NETWR[0],    // Net Value
          ernam:  invoice.ERNAM && invoice.ERNAM[0],    // Created By
          erdat:  invoice.ERDAT && invoice.ERDAT[0]     // Created On
        }));

        res.json({ success: true, message: 'Invoice data retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing data' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


// New route for generating invoice PDF
app.post('/api/invoice-pdf', async (req, res) => {
  const { customerId, invoiceNumber } = req.body;
  
  if (!customerId || !invoiceNumber) {
    return res.status(400).json({ error: 'Missing customer number or invoice number' });
  }

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_INVOICE_FORM>
        <P_KUNAG>${customerId}</P_KUNAG>
        <P_VBELN>${invoiceNumber}</P_VBELN>
      </urn:ZMK_FM_INVOICE_FORM>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_invoice_new_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_INVOICE_NEW_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });
      
      try {
        const pdfBase64 = result['soap-env:Envelope']['soap-env:Body'][0]['n0:ZMK_FM_INVOICE_FORMResponse'][0].EV_PDF[0];
        
        // Convert base64 to buffer
        const pdfBuffer = Buffer.from(pdfBase64, 'base64');
        
        // Set response headers for PDF
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename=invoice_${invoiceNumber}.pdf`);
        
        // Send the PDF
        res.send(pdfBuffer);
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing PDF data' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


// Vendor Portal

app.post('/api/vendor-login', async (req, res) => {
  const { IVendorId, IPassword } = req.body;

  if (!IVendorId || !IPassword) {
    return res.status(400).json({ success: false, message: 'Missing Vendor ID or password' });
  }

  const body = {
    IVendorId: IVendorId,
    IPassword: IPassword
  }

  try {
    
    const Response = await axios.post("http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_VEN_LOGIN_SRV/VendorLoginSet",body,  {
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      }
    });

    const { d } = Response.data;

    if (d && d.IStatus === 'S') {
      return res.json({ success: true, message: 'Login successful', data: d });
    } else {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

  } catch (error) {
    console.error('Login OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'SAP login failed',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});


// vendor rfq
app.get('/api/vendor-rfq', async (req, res) => {
  const { vendorId } = req.query;

  if (!vendorId) {
    return res.status(400).json({ success: false, message: 'Missing Vendor ID (vendorId)' });
  }

  try {
    const response = await axios.get(
      `http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_VEN_RFQ_SRV/VendorRFQSet?$filter=Lifnr eq '${vendorId}'`,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      }
    );

    const { d } = response.data;

    if (d && d.results && d.results.length > 0) {
      return res.json({ success: true, message: 'RFQ data fetched successfully', data: d.results });
    } else {
      return res.status(404).json({ success: false, message: 'No RFQ data found for this vendor' });
    }

  } catch (error) {
    console.error('RFQ OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'Failed to fetch RFQ data from SAP',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});


// vendor po
app.get('/api/vendor-po', async (req, res) => {
  const { vendorId } = req.query;

  if (!vendorId) {
    return res.status(400).json({ success: false, message: 'Missing Vendor ID (vendorId)' });
  }

  try {
    const response = await axios.get(
      `http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_VEN_PO_SRV/VendorPurchaseOrderSet?$filter=Lifnr eq '${vendorId}'`,
      {
        headers: {
          'Authorization': `Basic ${auth}`, // Reuse your encoded auth variable
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      }
    );

    const { d } = response.data;

    if (d && d.results && d.results.length > 0) {
      return res.json({ success: true, message: 'Purchase Order data fetched successfully', data: d.results });
    } else {
      return res.status(404).json({ success: false, message: 'No Purchase Orders found for this vendor' });
    }

  } catch (error) {
    console.error('Purchase Order OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'Failed to fetch Purchase Orders from SAP',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});


// vendor gr
app.get('/api/vendor-gr', async (req, res) => {
  const { vendorId } = req.query;

  if (!vendorId) {
    return res.status(400).json({ success: false, message: 'Missing Vendor ID (vendorId)' });
  }

  try {
    const response = await axios.get(
      `http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_VEN_GR_SRV/VendorGRSet?$filter=Lifnr eq '${vendorId}'`,
      {
        headers: {
          'Authorization': `Basic ${auth}`,  // use your base64 encoded SAP credentials
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      }
    );

    const { d } = response.data;

    if (d && d.results && d.results.length > 0) {
      return res.json({ success: true, message: 'Goods Receipt data fetched successfully', data: d.results });
    } else {
      return res.status(404).json({ success: false, message: 'No Goods Receipt data found for this vendor' });
    }

  } catch (error) {
    console.error('Goods Receipt OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'Failed to fetch Goods Receipt data from SAP',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});


//vendor invoices
app.get('/api/vendor-invoices', async (req, res) => {
  const { vendorId } = req.query;

  if (!vendorId) {
    return res.status(400).json({ success: false, message: 'Missing Vendor ID (vendorId)' });
  }

  try {
    const response = await axios.get(
      `http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_VEN_INVOICE_DETAILS_SRV/VendorInvoiceDetailsSet?$filter=Lifnr eq '${vendorId}'`,
      {
        headers: {
          'Authorization': `Basic ${auth}`, // Replace with your encoded SAP credentials
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      }
    );

    const { d } = response.data;

    if (d && d.results && d.results.length > 0) {
      return res.json({ success: true, message: 'Invoice data fetched successfully', data: d.results });
    } else {
      return res.status(404).json({ success: false, message: 'No invoice data found for this vendor' });
    }

  } catch (error) {
    console.error('Vendor Invoice OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'Failed to fetch invoice data from SAP',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});


// vendor payments and aging
app.get('/api/vendor-pa', async (req, res) => {
  const { vendorId } = req.query;

  if (!vendorId) {
    return res.status(400).json({ success: false, message: 'Missing Vendor ID (vendorId)' });
  }

  try {
    const response = await axios.get(
      `http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_VEN_PA_SRV/VendorPASet?$filter=Lifnr eq '${vendorId}'`,
      {
        headers: {
          'Authorization': `Basic ${auth}`, // Replace `auth` with your encoded credentials
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      }
    );

    const { d } = response.data;

    if (d && d.results && d.results.length > 0) {
      return res.json({
        success: true,
        message: 'Payments and aging data fetched successfully',
        data: d.results
      });
    } else {
      return res.status(404).json({
        success: false,
        message: 'No payments/aging data found for this vendor'
      });
    }

  } catch (error) {
    console.error('Payments Aging OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'Failed to fetch payments/aging data from SAP',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});


//vendor credit debit
app.get('/api/vendor-cr-db', async (req, res) => {
  const { vendorId } = req.query;

  if (!vendorId) {
    return res.status(400).json({ success: false, message: 'Missing Vendor ID (vendorId)' });
  }

  try {
    const response = await axios.get(
      `http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_VEN_CR_DB_SRV/VendorCreditDebitMemoSet?$filter=Lifnr eq '${vendorId}'`,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      }
    );

    const { d } = response.data;

    if (d && d.results && d.results.length > 0) {
      return res.json({
        success: true,
        message: 'Credit/Debit memo data fetched successfully',
        data: d.results
      });
    } else {
      return res.status(404).json({
        success: false,
        message: 'No credit/debit memo data found for this vendor'
      });
    }

  } catch (error) {
    console.error('Credit/Debit Memo OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'Failed to fetch credit/debit memo data from SAP',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});


//vendor profile
app.get('/api/vendor-profile', async (req, res) => {
  const { vendorId } = req.query;

  if (!vendorId) {
    return res.status(400).json({ success: false, message: 'Missing Vendor ID (vendorId)' });
  }

  try {
    const response = await axios.get(
      `http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_VEN_PROFILE_SRV/VendorProfileSet?$filter=Lifnr eq '${vendorId}'`,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      }
    );

    const { d } = response.data;

    if (d && d.results && d.results.length > 0) {
      return res.json({
        success: true,
        message: 'Vendor profile data fetched successfully',
        data: d.results[0] // Since SELECT SINGLE is used, only one record is expected
      });
    } else {
      return res.status(404).json({
        success: false,
        message: 'Vendor profile not found'
      });
    }

  } catch (error) {
    console.error('Vendor Profile OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'Failed to fetch vendor profile from SAP',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});


app.get('/api/vendor-invoice-pdf', async (req, res) => {
  const vendorId = req.query.vendorId;
  const Ebeln = req.query.Ebeln;

  if (!vendorId || !Ebeln) {
    return res.status(400).send('Missing vendorId or ebeln parameter');
  }

  try {
      const response = await axios.get(
          `http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_VEN_INVOICE_FORM_SRV/VendorInvoiceFormSet?$filter=Lifnr eq '${vendorId}' and Ebeln eq '${Ebeln}'`,
          {
            headers: {
              'Authorization': `Basic ${auth}`,
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'X-Requested-With': 'XMLHttpRequest'
            }
          }
      );

      // Assuming ev_pdf_base64 is part of the response entity set
      const resultSet = response.data.d?.results;
      if (!resultSet || resultSet.length === 0 || !resultSet[0].EvPdfBase64) {
          return res.status(404).send('PDF not found for this vendor');
      }

      const base64PDF = resultSet[0].EvPdfBase64;
      const pdfBuffer = Buffer.from(base64PDF, 'base64');

      res.set({
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename=VendorInvoice_${vendorId}.pdf`,
          'Content-Length': pdfBuffer.length
      });

      res.send(pdfBuffer);
  } catch (error) {
      console.error('Error fetching PDF:', error.message);
      res.status(500).send('Failed to fetch PDF from SAP');
  }
});



// Employee Portal

// employee login
app.post('/emp-auth', async (req, res) => {
  const { I_EMPLOYEE_ID, I_PASSWORD } = req.body;

  // Validate input
  if (!I_EMPLOYEE_ID || !I_PASSWORD) {
    return res.status(400).json({ error: 'Missing required fields: EMPLOYEE ID and PASSWORD are required' });
  }

  // Construct the SOAP XML request body
  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
    <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
      <soapenv:Header/>
      <soapenv:Body>
        <urn:ZMK_FM_EMP_LOGIN>
          <I_EMPLOYEE_ID>${I_EMPLOYEE_ID}</I_EMPLOYEE_ID>
          <I_PASSWORD>${I_PASSWORD}</I_PASSWORD>
        </urn:ZMK_FM_EMP_LOGIN>
      </soapenv:Body>
    </soapenv:Envelope>`;

  try {
    //console.log('Attempting to send SOAP request to SAP...');
    //console.log('Service URL:', SERVICE_URL);

    const response = await axios.post('http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_emp_login_rfc?sap-client=100', xmlBody, {
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'text/xml;charset=UTF-8',
        'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_EMP_LOGIN_RFC'
      }
    });

    //console.log('SOAP call successful');

    // Parse the XML response
    xml2js.parseString(response.data, (err, result) => {
      if (err) {
        console.error('Error parsing XML:', err);
        return res.status(500).json({ success: false, message: 'Error parsing response' });
      }

      //console.log('Parsed XML structure:', JSON.stringify(result, null, 2));

      try {
        // Access E_VALID from the nested structure, accounting for arrays
        const eValid = result['soap-env:Envelope']['soap-env:Body'][0]['n0:ZMK_FM_EMP_LOGINResponse'][0].E_VALID[0];
        
        if (eValid === 'S') {
          res.json({ success: true, message: 'Authentication successful' });
        } else {
          res.json({ success: false, message: 'Authentication failed' });
        }
      } catch (error) {
        console.error('Error accessing E_VALID in parsed XML:', error);
        res.status(500).json({ success: false, message: 'Error processing response' });
      }
    });

  } catch (err) {
    console.error('Error during SOAP call:', err.message);

    if (err.response) {
       console.error('Error response data:', err.response.data);
       console.error('Error response status:', err.response.status);
       console.error('Error response headers:', err.response.headers);

       // Attempt to parse potential SOAP fault in error response
       xml2js.parseString(err.response.data, { explicitArray: false, ignoreAttrs: true }, (parseErr, parseResult) => {
         if (parseErr) {
           console.error('Could not parse error response as XML:', parseErr);
           return res.status(err.response.status || 500).json({
             error: 'SOAP request failed',
             message: err.message,
             details: err.response.data.toString()
           });
         }

         try {
           const fault = parseResult['soap-env:Envelope']["soap-env:Body"]['soap-env:Fault'];
           if (fault) {
             return res.status(err.response.status || 500).json({
               error: 'SOAP Fault',
               message: fault.faultstring || 'Unknown SOAP fault',
               details: fault
             });
           }
         } catch (faultParseError) {
            console.error('Error extracting fault from parsed error XML:', faultParseError);
         }

         return res.status(err.response.status || 500).json({
           error: 'SOAP request failed',
           message: `HTTP status ${err.response.status}: ${err.response.statusText}`,
           details: err.response.data.toString()
         });
       });

    } else if (err.request) {
      console.error('No response received:', err.request);
      return res.status(500).json({
        error: 'No response from SAP service',
        message: err.message,
        details: err.request
      });
    } else {
      console.error('Error setting up request:', err.message);
      return res.status(500).json({
        error: 'Request setup error',
        message: err.message
      });
    }
  }
});


// employee profile
app.post('/api/emp-profile', async (req, res) => {
  const { I_EMPLOYEE_ID } = req.body;
  if (!I_EMPLOYEE_ID) return res.status(400).json({ error: 'Missing Employee ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_EMP_PROFILE>
        <I_EMPLOYEE_ID>${I_EMPLOYEE_ID}</I_EMPLOYEE_ID>
        <ET_PROFILE></ET_PROFILE>
      </urn:ZMK_FM_EMP_PROFILE>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_emp_profile_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_FM_EMP_PROFILE_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope?.['soap-env:Body'];
        const responseTag = body?.[0]?.['n0:ZMK_FM_EMP_PROFILEResponse'];
        const profileList = responseTag?.[0]?.ET_PROFILE;
        const items = profileList?.[0]?.item;

        if (!items || !Array.isArray(items)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = items.map(entry => ({
          pernr: entry.PERNR && entry.PERNR[0],
          vorna: entry.VORNA && entry.VORNA[0],
          nachn: entry.NACHN && entry.NACHN[0],
          gbdat: entry.GBDAT && entry.GBDAT[0],
          gesch: entry.GESCH && entry.GESCH[0],
          natio: entry.NATIO && entry.NATIO[0],
          bukrs: entry.BUKRS && entry.BUKRS[0],
          werks: entry.WERKS && entry.WERKS[0],
          btrtl: entry.BTRTL && entry.BTRTL[0],
          persg: entry.PERSG && entry.PERSG[0],
          persk: entry.PERSK && entry.PERSK[0],
          plans: entry.PLANS && entry.PLANS[0],
          usrid_long: entry.USRID_LONG && entry.USRID_LONG[0],
          ort01: entry.ORT01 && entry.ORT01[0],
          begda: entry.BEGDA && entry.BEGDA[0],
          schkz: entry.SCHKZ && entry.SCHKZ[0]
        }));

        res.json({ success: true, message: 'Employee profile retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing SAP response' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


// employee leaves
app.post('/api/emp-leave', async (req, res) => {
  const { I_EMPLOYEE_ID } = req.body;
  if (!I_EMPLOYEE_ID) return res.status(400).json({ error: 'Missing Employee ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_EMP_LEAVE>
        <I_EMPLOYEE_ID>${I_EMPLOYEE_ID}</I_EMPLOYEE_ID>
        <ET_LEAVES></ET_LEAVES>
      </urn:ZMK_FM_EMP_LEAVE>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_emp_leave_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_FM_EMP_LEAVE_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope?.['soap-env:Body'];
        const responseTag = body?.[0]?.['n0:ZMK_FM_EMP_LEAVEResponse'];
        const leaveList = responseTag?.[0]?.ET_LEAVES;
        const items = leaveList?.[0]?.item;

        if (!items || !Array.isArray(items)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = items.map(entry => ({
          pernr: entry.PERNR && entry.PERNR[0],
          kverb: entry.KVERB && entry.KVERB[0],
          awart: entry.AWART && entry.AWART[0],
          begda: entry.BEGDA && entry.BEGDA[0],
          endda: entry.ENDDA && entry.ENDDA[0],
          atext: entry.ATEXT && entry.ATEXT[0]
        }));

        res.json({ success: true, message: 'Employee leave details retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing SAP response' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


// employee salary
app.post('/api/emp-salary', async (req, res) => {
  const { I_EMPLOYEE_ID } = req.body;
  if (!I_EMPLOYEE_ID) return res.status(400).json({ error: 'Missing Employee ID' });

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_EMP_SALARY>
        <I_EMPLOYEE_ID>${I_EMPLOYEE_ID}</I_EMPLOYEE_ID>
        <ET_SALARY></ET_SALARY>
      </urn:ZMK_FM_EMP_SALARY>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_emp_salary_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:ZMK_FM_EMP_SALARY_RFC'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });

      try {
        const envelope = result['soap-env:Envelope'];
        const body = envelope?.['soap-env:Body'];
        const responseTag = body?.[0]?.['n0:ZMK_FM_EMP_SALARYResponse'];
        const salaryList = responseTag?.[0]?.ET_SALARY;
        const items = salaryList?.[0]?.item;

        if (!items || !Array.isArray(items)) {
          return res.status(200).json({ success: true, data: [] });
        }

        const formatted = items.map(entry => ({
          pernr: entry.PERNR && entry.PERNR[0],
          werks: entry.WERKS && entry.WERKS[0],
          btrtl: entry.BTRTL && entry.BTRTL[0],
          persg: entry.PERSG && entry.PERSG[0],
          persk: entry.PERSK && entry.PERSK[0],
          gbdat: entry.GBDAT && entry.GBDAT[0],
          gesch: entry.GESCH && entry.GESCH[0],
          bet01: entry.BET01 && entry.BET01[0],
          bet02: entry.BET02 && entry.BET02[0],
          lga01: entry.LGA01 && entry.LGA01[0],
          lga02: entry.LGA02 && entry.LGA02[0],
          trfgr: entry.TRFGR && entry.TRFGR[0],
          trfst: entry.TRFST && entry.TRFST[0],
          ansal: entry.ANSAL && entry.ANSAL[0],
          lgart: entry.LGART && entry.LGART[0],
          lgtxt: entry.LGTXT && entry.LGTXT[0],
          betrg: entry.BETRG && entry.BETRG[0],
          total_salary: entry.TOTAL_SALARY && entry.TOTAL_SALARY[0]
        }));

        res.json({ success: true, message: 'Employee salary details retrieved', data: formatted });
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing SAP response' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});


// employee pay slip pdf
app.post('/api/emp-pay-slip-pdf', async (req, res) => {
  const { employeeId } = req.body;
  
  if (!employeeId) {
    return res.status(400).json({ error: 'Missing Employee Number' });
  }

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">
    <soapenv:Header/>
    <soapenv:Body>
      <urn:ZMK_FM_EMP_PAY_SLIP_FORM>
        <P_EMPID>${employeeId}</P_EMPID>
      </urn:ZMK_FM_EMP_PAY_SLIP_FORM>
    </soapenv:Body>
  </soapenv:Envelope>`;

  try {
    const response = await axios.post(
      'http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zmk_emp_pay_slip_rfc?sap-client=100',
      xmlBody,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'urn:sap-com:document:sap:rfc:functions:zmk_emp_pay_slip_rfc'
        }
      }
    );

    xml2js.parseString(response.data, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: 'Error parsing XML' });
      
      try {
        const pdfBase64 = result['soap-env:Envelope']['soap-env:Body'][0]['n0:ZMK_FM_EMP_PAY_SLIP_FORMResponse'][0].EV_PDF[0];
        
        // Convert base64 to buffer
        const pdfBuffer = Buffer.from(pdfBase64, 'base64');
        
        // Set response headers for PDF
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename=invoice_${employeeId}.pdf`);
        
        // Send the PDF
        res.send(pdfBuffer);
      } catch (error) {
        res.status(500).json({ success: false, message: 'Error processing PDF data' });
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'SOAP request failed', message: err.message });
  }
});



// Maintenance Portal

// maintenance login
app.post('/api/maint-login', async (req, res) => {
  const { Pernr, Password } = req.body;

  if (!Pernr || !Password) {
    return res.status(400).json({ success: false, message: 'Missing Maintenance ID or password' });
  }

  const body = {
    Pernr: Pernr,
    Password: Password
  }

  try {
    
    const Response = await axios.post("http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_MAINT_LOGIN_SRV/MaintenanceLoginSet",body,  {
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      }
    });

    const { d } = Response.data;

    if (d && d.Status === 'S') {
      return res.json({ success: true, message: 'Login successful', data: d });
    } else {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

  } catch (error) {
    console.error('Login OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'SAP login failed',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});


// maintenance notification

app.get('/api/maint-notification', async (req, res) => {
  const { Pernr } = req.query;

  if (!Pernr) {
    return res.status(400).json({ success: false, message: 'Missing maintenance id (Employee Id)' });
  }

  try {
    const response = await axios.get(
      `http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_MAINT_NOTIFICATION_SRV/MaintenanceNotificationSet?$filter=Pernr eq '${Pernr}'`,
      {
        headers: {
          'Authorization': `Basic ${auth}`, // Reuse your encoded auth variable
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      }
    );

    const { d } = response.data;

    if (d && d.results && d.results.length > 0) {
      return res.json({ success: true, message: 'Notifications data fetched successfully', data: d.results });
    } else {
      return res.status(404).json({ success: false, message: 'No Notifications found for this Employee' });
    }

  } catch (error) {
    console.error('Notifications OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'Failed to fetch notifications from SAP',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});


// maintenance work order
app.get('/api/maint-work-order', async (req, res) => {
  const { Pernr } = req.query;

  if (!Pernr) {
    return res.status(400).json({ success: false, message: 'Missing maintenance id (Employee Id)' });
  }

  try {
    const response = await axios.get(
      `http://azktlds5cp.kcloud.com:8000/sap/opu/odata/sap/ZMK_GW_MAINT_WORK_ORDER_SRV/MaintenanceWorkOrderSet?$filter=Pernr eq '${Pernr}'`,
      {
        headers: {
          'Authorization': `Basic ${auth}`, // Reuse your encoded auth variable
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      }
    );

    const { d } = response.data;

    if (d && d.results && d.results.length > 0) {
      return res.json({ success: true, message: 'Notifications data fetched successfully', data: d.results });
    } else {
      return res.status(404).json({ success: false, message: 'No Notifications found for this Employee' });
    }

  } catch (error) {
    console.error('Notifications OData error:', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: 'Failed to fetch notifications from SAP',
        error: error.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});






// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
  //console.log('SAP Service URL:', SERVICE_URL);
  //  app.listen(3000, '0.0.0.0', () => { ... });
});