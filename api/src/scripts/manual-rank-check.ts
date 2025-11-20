#!/usr/bin/env node
/**
 * Manual Rank Checker
 * 
 * Reads keywords from a text file and checks their rankings.
 * Generates a markdown report with results.
 * NO DATABASE - just pure rank checking with local output.
 * 
 * Usage:
 *   tsx src/scripts/manual-rank-check.ts --domain=example.com --input=keywords.txt --output=report.md
 *   tsx src/scripts/manual-rank-check.ts -d example.com -i keywords.txt -o report.md
 * 
 * Input file format (keywords.txt):
 *   keyword one
 *   keyword two
 *   keyword three
 * 
 * Optional flags:
 *   --location=IN (default: IN for India)
 *   --language=en (default: en)
 */

import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import puppeteer, { Browser, Page } from 'puppeteer';
import * as cheerio from 'cheerio';

interface RankCheckResult {
  keyword: string;
  bestPosition: number | null;
  bestUrl: string | null;
  allResults: Array<{
    url: string;
    position: number;
    title: string;
  }>;
  hasCannibalization: boolean;
  cannibalizationScore: number;
  checkedAt: Date;
  error?: string;
}

interface CliArgs {
  domain: string;
  input: string;
  output: string;
  location: string;
  language: string;
}

function parseArgs(): CliArgs {
  const args = process.argv.slice(2);
  const parsed: Partial<CliArgs> = {
    location: 'IN', // Default India
    language: 'en',
  };

  for (const arg of args) {
    if (arg.startsWith('--domain=') || arg.startsWith('-d=')) {
      parsed.domain = arg.split('=')[1];
    } else if (arg.startsWith('--input=') || arg.startsWith('-i=')) {
      parsed.input = arg.split('=')[1];
    } else if (arg.startsWith('--output=') || arg.startsWith('-o=')) {
      parsed.output = arg.split('=')[1];
    } else if (arg.startsWith('--location=')) {
      parsed.location = arg.split('=')[1];
    } else if (arg.startsWith('--language=')) {
      parsed.language = arg.split('=')[1];
    }
  }

  // Validate required args
  if (!parsed.domain || !parsed.input || !parsed.output) {
    console.error('❌ Missing required arguments\n');
    console.log('Usage:');
    console.log('  npm run rank:check -- --domain=example.com --input=keywords.txt --output=report.md\n');
    console.log('Options:');
    console.log('  --domain, -d    Domain to check (required)');
    console.log('  --input, -i     Input txt file with keywords (required)');
    console.log('  --output, -o    Output markdown file (required)');
    console.log('  --location      Location code (default: IN)');
    console.log('  --language      Language code (default: en)');
    process.exit(1);
  }

  return parsed as CliArgs;
}

function readKeywordsFromFile(filePath: string): string[] {
  try {
    const absolutePath = resolve(filePath);
    const content = readFileSync(absolutePath, 'utf-8');
    const keywords = content
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && !line.startsWith('#')); // Allow comments with #
    
    return keywords;
  } catch (error) {
    console.error(`❌ Failed to read input file: ${filePath}`);
    throw error;
  }
}

/**
 * Extract base domain (handles subdomains, www, etc.)
 */
function getBaseDomain(domain: string): string {
  domain = domain.replace(/^https?:\/\//, '');
  domain = domain.replace(/^www\./, '');
  domain = domain.replace(/\/$/, '');
  return domain;
}

/**
 * Check if a URL belongs to the target domain
 */
function urlMatchesDomain(url: string, targetDomain: string): boolean {
  try {
    const baseDomain = getBaseDomain(targetDomain);
    const urlObj = new URL(url);
    const urlHostname = urlObj.hostname.replace(/^www\./, '');
    
    // Check if hostname matches or is a subdomain
    return urlHostname === baseDomain || urlHostname.endsWith('.' + baseDomain);
  } catch {
    return false;
  }
}

async function checkSingleKeyword(
  browser: Browser,
  domain: string,
  keyword: string,
  location: string,
  language: string
): Promise<Array<{ url: string; position: number; title: string }>> {
  const page = await browser.newPage();
  
  try {
    // Set viewport and user agent
    await page.setViewport({ width: 1920, height: 1080 });
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    const googleDomain = location === 'US' ? 'google.com' : 'google.co.in';
    const url = `https://www.${googleDomain}/search?q=${encodeURIComponent(keyword)}&hl=${language}&gl=${location}&num=100`;
    
    console.log(`  🔗 URL: ${url.substring(0, 80)}...`);
    
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    
    // Wait for search results to load
    try {
      await page.waitForSelector('#search', { timeout: 10000 });
    } catch (e) {
      console.log(`  ⚠️  Timeout waiting for #search selector, continuing anyway...`);
    }
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Normalize target domain
    const normalizedDomain = getBaseDomain(domain).toLowerCase();
    
    // Extract results using browser context (not Cheerio)
    const results = await page.evaluate((targetDomain) => {
      const allResults: Array<{ url: string; position: number; title: string }> = [];
      
      // Google search result selectors
      const resultElements = document.querySelectorAll('#search .g, #rso .g, div.g');
      
      console.log(`Found ${resultElements.length} result elements`);
      
      let position = 1;
      resultElements.forEach((el: any) => {
        const linkElement = el.querySelector('a[href]');
        const titleElement = el.querySelector('h3');
        
        if (linkElement && linkElement.getAttribute('href')) {
          const href = linkElement.getAttribute('href') || '';
          const title = titleElement?.textContent || '';
          
          // Skip ads and non-organic results
          if (!href.includes('google.com') && !href.includes('/aclk?') && href.startsWith('http')) {
            try {
              const url = new URL(href);
              const resultDomain = url.hostname.toLowerCase().replace(/^www\./, '');
              
              // Check if this is our target domain
              if (resultDomain === targetDomain || resultDomain.endsWith(`.${targetDomain}`)) {
                allResults.push({
                  url: href,
                  position,
                  title
                });
              }
              
              position++;
            } catch (e) {
              // Invalid URL, skip
            }
          }
        }
      });

      return allResults;
    }, normalizedDomain);
    
    console.log(`  📄 Found ${results.length} matches for ${domain}`);
    if (results.length > 0) {
      results.forEach(r => console.log(`  ✅ Position ${r.position}: ${r.url}`));
    }
    
    results.sort((a, b) => a.position - b.position);
    
    return results;
  } catch (error) {
    console.error(`  ❌ Error:`, error instanceof Error ? error.message : error);
    throw error;
  } finally {
    await page.close();
  }
}

async function checkKeywordRanks(
  browser: Browser,
  domain: string,
  keywords: string[],
  location: string,
  language: string
): Promise<RankCheckResult[]> {
  const results: RankCheckResult[] = [];
  
  console.log(`\n🔍 Checking ${keywords.length} keywords for ${domain}...\n`);
  
  for (let i = 0; i < keywords.length; i++) {
    const keyword = keywords[i];
    const progress = `[${i + 1}/${keywords.length}]`;
    
    try {
      console.log(`${progress} Checking: "${keyword}"`);
      
      const allResults = await checkSingleKeyword(
        browser,
        domain,
        keyword,
        location,
        language
      );
      
      const bestPosition = allResults.length > 0 ? allResults[0].position : null;
      const bestUrl = allResults.length > 0 ? allResults[0].url : null;
      const hasCannibalization = allResults.length > 1;
      
      // Calculate cannibalization score
      let cannibalizationScore = 0;
      if (hasCannibalization && bestPosition) {
        const positions = allResults.map((r: { position: number }) => r.position);
        const avgPosition = positions.reduce((a: number, b: number) => a + b, 0) / positions.length;
        const spread = Math.max(...positions) - Math.min(...positions);
        cannibalizationScore = Math.min(100, Math.round((spread * 2) + (avgPosition - bestPosition) * 5));
      }
      
      results.push({
        keyword,
        bestPosition,
        bestUrl,
        allResults,
        hasCannibalization,
        cannibalizationScore,
        checkedAt: new Date(),
      });
      
      if (bestPosition) {
        console.log(`  ✅ Position ${bestPosition} - ${bestUrl}`);
        if (hasCannibalization) {
          console.log(`  ⚠️  ${allResults.length} pages competing (score: ${cannibalizationScore})`);
        }
      } else {
        console.log(`  ❌ Not in top 100`);
      }
      
      // Small delay between checks to be respectful
      if (i < keywords.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
      
    } catch (error) {
      console.error(`  ❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      results.push({
        keyword,
        bestPosition: null,
        bestUrl: null,
        allResults: [],
        hasCannibalization: false,
        cannibalizationScore: 0,
        checkedAt: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
  
  return results;
}

function generateMarkdownReport(
  domain: string,
  location: string,
  language: string,
  results: RankCheckResult[]
): string {
  const timestamp = new Date().toISOString();
  const ranked = results.filter(r => r.bestPosition !== null);
  const notRanked = results.filter(r => r.bestPosition === null && !r.error);
  const errors = results.filter(r => r.error);
  const cannibalized = results.filter(r => r.hasCannibalization);
  
  // Calculate stats
  const top3 = ranked.filter(r => r.bestPosition! <= 3).length;
  const top10 = ranked.filter(r => r.bestPosition! <= 10).length;
  const top20 = ranked.filter(r => r.bestPosition! <= 20).length;
  const top50 = ranked.filter(r => r.bestPosition! <= 50).length;
  
  let md = `# Rank Tracking Report\n\n`;
  md += `**Domain:** ${domain}  \n`;
  md += `**Location:** ${location}  \n`;
  md += `**Language:** ${language}  \n`;
  md += `**Generated:** ${timestamp}  \n\n`;
  
  md += `---\n\n`;
  
  // Summary
  md += `## 📊 Summary\n\n`;
  md += `| Metric | Count |\n`;
  md += `|--------|-------|\n`;
  md += `| Total Keywords Checked | ${results.length} |\n`;
  md += `| Ranking in Top 100 | ${ranked.length} (${Math.round(ranked.length / results.length * 100)}%) |\n`;
  md += `| Not Ranking | ${notRanked.length} |\n`;
  md += `| Errors | ${errors.length} |\n`;
  md += `| Cannibalization Issues | ${cannibalized.length} |\n\n`;
  
  md += `### Position Distribution\n\n`;
  md += `| Range | Count |\n`;
  md += `|-------|-------|\n`;
  md += `| Top 3 | ${top3} |\n`;
  md += `| Top 10 | ${top10} |\n`;
  md += `| Top 20 | ${top20} |\n`;
  md += `| Top 50 | ${top50} |\n`;
  md += `| 51-100 | ${ranked.length - top50} |\n\n`;
  
  md += `---\n\n`;
  
  // Ranked keywords table
  if (ranked.length > 0) {
    md += `## ✅ Ranked Keywords (${ranked.length})\n\n`;
    md += `| Keyword | Position | URL | Cannibalization |\n`;
    md += `|---------|----------|-----|------------------|\n`;
    
    // Sort by position
    const sortedRanked = [...ranked].sort((a, b) => a.bestPosition! - b.bestPosition!);
    
    for (const result of sortedRanked) {
      const cannibalizationInfo = result.hasCannibalization 
        ? `⚠️ ${result.allResults.length} pages (score: ${result.cannibalizationScore})`
        : '✓ No issues';
      
      md += `| ${result.keyword} | **${result.bestPosition}** | ${result.bestUrl} | ${cannibalizationInfo} |\n`;
    }
    md += `\n`;
  }
  
  // Cannibalization details
  if (cannibalized.length > 0) {
    md += `---\n\n`;
    md += `## ⚠️ Cannibalization Issues (${cannibalized.length})\n\n`;
    
    for (const result of cannibalized) {
      md += `### ${result.keyword}\n\n`;
      md += `**Best Position:** ${result.bestPosition}  \n`;
      md += `**Competing Pages:** ${result.allResults.length}  \n`;
      md += `**Severity Score:** ${result.cannibalizationScore}/100  \n\n`;
      
      md += `| Position | URL | Title |\n`;
      md += `|----------|-----|-------|\n`;
      
      for (const page of result.allResults) {
        md += `| ${page.position} | ${page.url} | ${page.title || 'N/A'} |\n`;
      }
      
      md += `\n`;
    }
  }
  
  // Not ranked
  if (notRanked.length > 0) {
    md += `---\n\n`;
    md += `## ❌ Not Ranking in Top 100 (${notRanked.length})\n\n`;
    
    for (const result of notRanked) {
      md += `- ${result.keyword}\n`;
    }
    md += `\n`;
  }
  
  // Errors
  if (errors.length > 0) {
    md += `---\n\n`;
    md += `## 🚫 Errors (${errors.length})\n\n`;
    md += `| Keyword | Error |\n`;
    md += `|---------|-------|\n`;
    
    for (const result of errors) {
      md += `| ${result.keyword} | ${result.error} |\n`;
    }
    md += `\n`;
  }
  
  md += `---\n\n`;
  md += `*Report generated by SEO Tools - Manual Rank Checker*\n`;
  
  return md;
}

async function main() {
  const args = parseArgs();
  
  console.log('🚀 Manual Rank Checker');
  console.log('======================\n');
  console.log(`Domain:   ${args.domain}`);
  console.log(`Input:    ${args.input}`);
  console.log(`Output:   ${args.output}`);
  console.log(`Location: ${args.location}`);
  console.log(`Language: ${args.language}`);
  
  let browser: Browser | undefined;
  
  try {
    // Read keywords
    const keywords = readKeywordsFromFile(args.input);
    console.log(`\n✅ Loaded ${keywords.length} keywords from ${args.input}`);
    
    // Launch browser
    console.log('🌐 Launching browser...');
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    console.log('✅ Browser ready');
    
    // Check ranks
    const results = await checkKeywordRanks(
      browser,
      args.domain,
      keywords,
      args.location,
      args.language
    );
    
    // Generate report
    console.log('\n📝 Generating markdown report...');
    const markdown = generateMarkdownReport(
      args.domain,
      args.location,
      args.language,
      results
    );
    
    // Write to file
    const outputPath = resolve(args.output);
    writeFileSync(outputPath, markdown, 'utf-8');
    console.log(`✅ Report saved to: ${outputPath}`);
    
    // Summary
    const ranked = results.filter(r => r.bestPosition !== null).length;
    const top10 = results.filter(r => r.bestPosition && r.bestPosition <= 10).length;
    const cannibalized = results.filter(r => r.hasCannibalization).length;
    
    console.log('\n📊 Quick Summary:');
    console.log(`   Ranked: ${ranked}/${results.length} (${Math.round(ranked / results.length * 100)}%)`);
    console.log(`   Top 10: ${top10}`);
    console.log(`   Cannibalization: ${cannibalized} keywords`);
    
  } catch (error) {
    console.error('\n❌ Failed:', error);
    process.exit(1);
  } finally {
    // Cleanup
    if (browser) {
      await browser.close();
      console.log('\n🧹 Browser closed');
    }
  }
}

main();
