import axios from 'axios';

const SKYFLOW_VAULT_URL = 'https://a370a9658141.vault.skyflowapis-preview.com/v1/vaults/j772d31147944e21bf2eb1910f2c936c';
const SKYFLOW_TOKEN = 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJhY2MiOiJ1ODE3NDBkMzIxNWU0NTgzYjI2NTgxZGQ4MzU4M2ZhNiIsImF1ZCI6Imh0dHBzOi8vbWFuYWdlLnNreWZsb3dhcGlzLXByZXZpZXcuY29tIiwiZXhwIjoxNzYzODQ0NzE3LCJpYXQiOjE3NjM3NTgzMTcsImlzcyI6InNhLWF1dGhAbWFuYWdlLnNreWZsb3dhcGlzLXByZXZpZXcuY29tIiwianRpIjoiZmVlNzAyN2NhMWVhNDVkZWI4N2QzMDY3Y2YwMmQwNzUiLCJzdWIiOiJhYjIxMWRmODg5Y2E0NjlmYWYwYTAxYzdmMzI4NDhmMiJ9.YWjdIhjIL8W65xpMPFk8npGAyMhlCLhEYaqvcuhWnzpN7uEGNAzwk4FHgKa7kQwNZTDgBJFNVFBS2eSjn45eixLfyDL-yG-VINZ_hDYATLQLJbwZjgi1McFndLK0wEZh1zkySvZ36PF9BNGJNX5ZZeX7rAHc_14WQSDlvmCqVAzOzo0YJ51TgpArUB2VxJ4BYUiex9eQGIjW7s9_D_0uiS_VkcC_MEs0L5EJwMXMktLUocfSEmSfAlEd7Eyze3bFC4PQZr9q4A49vAFqHSzhS0EF5FX463VNgKOlrTdjLQgpfQXwO_ZO0QucmHLuRk5k4bgA7utT7paBzdot2vkcyQ';
const SKYFLOW_ACCOUNT_ID = 'u81740d3215e4583b26581dd83583fa6';

/**
 * Extract PII entities from text - send full text to SkyFlow
 */
const extractPIIEntities = (text, patientName) => {
  // Extract phone numbers
  const phoneRegex = /(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})/g;
  const phones = text.match(phoneRegex);
  
  // Extract dates (potential DOB)
  const dateRegex = /\b(\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/g;
  const dates = text.match(dateRegex);
  
  // Extract SSN patterns
  const ssnRegex = /\b\d{3}-\d{2}-\d{4}\b/g;
  const ssns = text.match(ssnRegex);
  
  // Extract account numbers
  const accountRegex = /\b[A-Z]?\d{8,12}\b/g;
  const accounts = text.match(accountRegex);

  const entities = {
    dob_entity: dates && dates.length > 0 ? dates[0] : 'Unknown',
    phone_number_entity: phones && phones.length > 0 ? phones[0] : 'Unknown',
    ssn_entity: ssns && ssns.length > 0 ? ssns[0] : 'Unknown',
    account_number_entity: accounts && accounts.length > 0 ? accounts[0] : 'Unknown',
    medical_history: text, // Send full extracted text
    user_name: patientName || 'Unknown',
  };

  return entities;
};

/**
 * De-identify patient data using SkyFlow
 */
export const deidentifyPatientData = async (extractedText, patientName) => {
  try {
    console.log('\n🔒 ========================================');
    console.log('🔒 STEP: De-identifying patient data with SkyFlow');
    console.log('🔒 ========================================');

    // Extract PII entities from text
    const entities = extractPIIEntities(extractedText, patientName);
    console.log('📋 Extracted PII entities:');
    console.log('  - user_name:', entities.user_name);
    console.log('  - dob_entity:', entities.dob_entity);
    console.log('  - phone_number_entity:', entities.phone_number_entity);
    console.log('  - ssn_entity:', entities.ssn_entity);
    console.log('  - account_number_entity:', entities.account_number_entity);
    console.log('  - medical_history length:', entities.medical_history.length, 'characters');

    const requestPayload = {
      records: [
        {
          fields: entities,
        },
      ],
    };

    console.log('\n📤 Calling SkyFlow API...');
    console.log('URL:', `${SKYFLOW_VAULT_URL}/patientdata`);
    console.log('Payload:', JSON.stringify(requestPayload, null, 2));

    // Call SkyFlow API
    const response = await axios.post(
      `${SKYFLOW_VAULT_URL}/patientdata`,
      requestPayload,
      {
        headers: {
          'Authorization': `Bearer ${SKYFLOW_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('\n✅ SkyFlow API Response:');
    console.log(JSON.stringify(response.data, null, 2));
    console.log('🔒 ========================================\n');

    return {
      success: true,
      deidentifiedData: response.data,
      originalEntities: entities,
    };
  } catch (error) {
    console.error('\n❌ ========================================');
    console.error('❌ SkyFlow de-identification error:');
    console.error('Status:', error.response?.status);
    console.error('Data:', JSON.stringify(error.response?.data, null, 2));
    console.error('Message:', error.message);
    console.error('❌ ========================================\n');
    
    // Return mock de-identified data for demo if SkyFlow fails
    return {
      success: false,
      deidentifiedData: {
        records: [{
          skyflow_id: `mock_${Date.now()}`,
          tokens: null,
        }],
      },
      originalEntities: extractPIIEntities(extractedText, patientName),
      error: error.message,
    };
  }
};

/**
 * Retrieve de-identified data from SkyFlow using skyflow_id
 * This will be used by Postman demasking agent
 */
export const retrieveDeidentifiedData = async (skyflowId) => {
  try {
    console.log(`🔓 Retrieving de-identified data for SkyFlow ID: ${skyflowId}`);
    
    const response = await axios.get(
      `${SKYFLOW_VAULT_URL}/patientdata/${skyflowId}`,
      {
        headers: {
          'X-SKYFLOW-ACCOUNT-ID': SKYFLOW_ACCOUNT_ID,
          'Authorization': `Bearer ${SKYFLOW_TOKEN}`,
        },
      }
    );

    console.log('✅ Retrieved de-identified data from SkyFlow');
    return response.data;
  } catch (error) {
    console.error('❌ Error retrieving from SkyFlow:', error.response?.data || error.message);
    throw new Error('Failed to retrieve de-identified data');
  }
};
