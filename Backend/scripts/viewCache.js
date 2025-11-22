#!/usr/bin/env node
import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const REDIS_URL = process.env.REDIS_URL;

const client = createClient({
  url: REDIS_URL,
});

client.on('error', (err) => console.error('Redis Error:', err));

async function viewCache() {
  try {
    await client.connect();
    console.log('\n🔴 Redis Cache Viewer');
    console.log('═'.repeat(80));
    
    // Get all keys
    const allKeys = await client.keys('*');
    console.log(`\n📊 Total Keys: ${allKeys.length}\n`);
    
    // Group keys by type
    const llmKeys = allKeys.filter(k => k.startsWith('llm:cache:'));
    const patientKeys = allKeys.filter(k => k.startsWith('patient:research:'));
    
    console.log(`📦 LLM Cache: ${llmKeys.length} entries`);
    console.log(`👤 Patient Research: ${patientKeys.length} entries`);
    console.log('─'.repeat(80));
    
    // Display LLM Cache
    if (llmKeys.length > 0) {
      console.log('\n🧠 LLM CACHE ENTRIES:');
      console.log('═'.repeat(80));
      
      for (let i = 0; i < Math.min(llmKeys.length, 5); i++) {
        const key = llmKeys[i];
        const data = await client.get(key);
        if (data) {
          const parsed = JSON.parse(data);
          const age = Math.floor((Date.now() - parsed.timestamp) / 1000);
          const ageStr = age < 60 ? `${age}s` : age < 3600 ? `${Math.floor(age/60)}m` : `${Math.floor(age/3600)}h`;
          
          console.log(`\n${i + 1}. Query: "${parsed.query}"`);
          console.log(`   Age: ${ageStr} | TTL: ${parsed.ttl}s | Results: ${parsed.results?.length || 0}`);
          if (parsed.patientContext && Object.keys(parsed.patientContext).length > 0) {
            console.log(`   Context: ${JSON.stringify(parsed.patientContext)}`);
          }
        }
      }
      
      if (llmKeys.length > 5) {
        console.log(`\n   ... and ${llmKeys.length - 5} more entries`);
      }
    }
    
    // Display Patient Research
    if (patientKeys.length > 0) {
      console.log('\n\n👥 PATIENT RESEARCH ENTRIES:');
      console.log('═'.repeat(80));
      
      for (let i = 0; i < Math.min(patientKeys.length, 5); i++) {
        const key = patientKeys[i];
        const patientId = key.replace('patient:research:', '');
        const data = await client.get(key);
        if (data) {
          const parsed = JSON.parse(data);
          console.log(`\n${i + 1}. Patient ID: ${patientId}`);
          console.log(`   Query: ${parsed.query || 'N/A'}`);
          console.log(`   Results: ${parsed.results?.length || 0} items`);
          console.log(`   Timestamp: ${parsed.timestamp || 'N/A'}`);
        }
      }
      
      if (patientKeys.length > 5) {
        console.log(`\n   ... and ${patientKeys.length - 5} more entries`);
      }
    }
    
    // Memory usage
    console.log('\n\n💾 MEMORY INFO:');
    console.log('═'.repeat(80));
    const info = await client.info('memory');
    const usedMemory = info.match(/used_memory_human:(.+)/)?.[1]?.trim();
    const peakMemory = info.match(/used_memory_peak_human:(.+)/)?.[1]?.trim();
    console.log(`Used Memory: ${usedMemory || 'N/A'}`);
    console.log(`Peak Memory: ${peakMemory || 'N/A'}`);
    
    console.log('\n' + '═'.repeat(80));
    console.log('✅ Done!\n');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    await client.quit();
  }
}

viewCache();
