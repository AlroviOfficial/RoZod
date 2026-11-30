import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { basename, dirname, join } from 'path';
import { promisify } from 'util';
import { exec as execOld } from 'child_process';
const exec = promisify(execOld);
import pLimit from 'p-limit';
import { generateZodClientFromOpenAPI, getZodClientTemplateContext } from '@alexop/openapi-zod-client';
import parser from '@apidevtools/swagger-parser';

const limit = pLimit(2);

const schemaOverrides = JSON.parse(readFileSync('schema_overrides.json', 'utf-8'));

const FOLDER_OPENAPI = 'openapi';
const FOLDER_ZODIOS = 'src/endpoints';
const FOLDER_OPENCLOUD = 'src/opencloud';

import HB from 'handlebars';
const handlebars = HB.create();

function ensureDirExists(dir) {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

handlebars.registerHelper("ifeq", function (a, b, options) {
  if (a === b) {
    return options.fn(this);
  }

  return options.inverse(this);
});
handlebars.registerHelper("ifNotEmptyObj", function (obj, options) {
  if (typeof obj === "object" && Object.keys(obj).length > 0) {
    return options.fn(this);
  }

  return options.inverse(this);
});
handlebars.registerHelper("toCamelCase", function (input) {
  if (/^[a-z][a-zA-Z0-9]*$/.test(input)) {
    return input
  }

  const words = input.split(/[\s_-]/);
  return words
    .map((word, index) => {
      if (index === 0) {
        return word.toLowerCase();
      }

      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join("");
});
handlebars.registerHelper('toUpperCase', (str) => str.toUpperCase());

handlebars.registerHelper('regexReplace', (str, regex, replace) => {
  return str.replace(new RegExp(regex), replace);
});

handlebars.registerHelper('json', (value) => JSON.stringify(value));

handlebars.registerHelper('normalizePathForJS', (method, path) => {
  // Special case handling for endpoints with colons as action indicators like "asset:archive"
  if (path.includes('/:')) {
    const actionMatch = path.match(/\/([^\/]+):([\w-]+)$/);
    if (actionMatch) {
      // Extract the resource and action (e.g., "assetId:archive" -> "assetId" and "archive")
      const resource = actionMatch[1];
      const action = actionMatch[2];

      // Reconstruct path with the action as a separate segment
      path = path.replace(`/${resource}:${action}`, `/${resource}/${action}`);
    }
  }

  // Step 1: Replace colons with underscores, since colons can't be in JS identifiers
  path = path.replace(/:/g, '_');

  // Step 2: Replace hyphens with camelCase
  path = path.replace(/-(\w)/g, (_, c) => c.toUpperCase());
  path = path.replace(/-/g, '');

  // Step 3: Handle standard-datastores and other hyphenated names
  path = path.replace(/standardDatastores/g, 'datastores');
  path = path.replace(/orderedDatastores/g, 'orderedDatastores');

  // Step 4: Remove the version prefix
  path = path.replace(/^\/v\d+\//, '/');

  // Step 5: Replace _ with camelCase for path parameters (e.g., Group_id -> GroupId)
  path = path.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

  // Step 5: Split path into meaningful segments
  const segments = path.split('/').filter(Boolean);

  let finalName = method.toLowerCase();

  // For endpoints with many segments, use a more structured approach
  if (segments.length > 0) {
    finalName += segments[0].charAt(0).toUpperCase() + segments[0].slice(1);

    for (let i = 1; i < segments.length; i++) {
      let segment = segments[i];

      // If this segment is a placeholder (starts with underscore after colon replacement)
      if (segment.startsWith('_')) {
        // Replace with "By" + parameter name with capital first letter
        const paramName = segment.substring(1);
        finalName += 'By' + paramName.charAt(0).toUpperCase() + paramName.slice(1);
      } else {
        // Regular segment - add with capital first letter
        finalName += segment.charAt(0).toUpperCase() + segment.slice(1);
      }
    }
  }

  // Fix any remaining special characters that aren't valid in JS identifiers
  finalName = finalName.replace(/[^\w$]/g, '');

  return finalName;
});

// --- Zod v4 compatibility helpers ------------------------------------------------------------

/**
 * Fix regex patterns that have unescaped forward slashes inside the pattern.
 * e.g. /^(user|group)/\d+$/ -> /^(user|group)\/\d+$/
 */
function fixUnescapedRegexSlashes(content) {
  // Fix the specific pattern from toolbox.ts: /^(user|group)/\d+$/
  return content.replace(
    /\.regex\(\/\^?\(user\|group\)\/\\d\+\$?\/\)/g,
    '.regex(/^(user|group)\\/\\d+$/)'
  );
}

/**
 * Fix invalid enum defaults where the default is not one of the valid enum values.
 * This handles cases like z.enum(['Invalid', 'Legacy', 'Icu']).optional().default('1')
 * or z.enum(["Invalid", "Legacy", "Icu"]).optional().default("1")
 * where '1' is not a valid enum value.
 */
function fixInvalidEnumDefaults(content) {
  // Match z.enum([...]).optional().default('...') or z.enum([...]).optional().default("...")
  // Captures: enum values array, quote char, and the default value
  return content.replace(
    /z\.enum\(\[([^\]]+)\]\)\.optional\(\)\.default\((['"])([^'"]+)\2\)/g,
    (match, enumValuesStr, quoteChar, defaultValue) => {
      // Parse the enum values from the captured group (handles both ' and " quotes)
      const enumValues = enumValuesStr
        .split(',')
        .map(v => v.trim().replace(/^['"]|['"]$/g, ''));

      // Check if the default value is valid
      if (enumValues.includes(defaultValue)) {
        return match; // Default is valid, no change needed
      }

      // Default is invalid, use the first enum value instead
      const firstValue = enumValues[0];
      return `z.enum([${enumValuesStr}]).optional().default(${quoteChar}${firstValue}${quoteChar})`;
    }
  );
}

/**
 * Fix regex patterns with double backslashes before forward slashes.
 * e.g. /^[0-9]+\\/.+/ -> /^[0-9]+\/.+/
 * The double backslash causes the regex to terminate prematurely since \\ is a 
 * literal backslash and the following / ends the regex.
 */
function fixDoubleBackslashInRegex(content) {
  // Match .regex(/.../) patterns and fix \\/ to \/
  return content.replace(
    /\.regex\(\/([^/]*)\\\\\/(.*?)\/\)/g,
    '.regex(/$1\\/$2/)'
  );
}

/**
 * Rewrite the Zod v3 single-argument z.record(valueSchema), which the generator emits for
 * `additionalProperties` dictionaries, to Zod v4's z.record(z.string(), valueSchema).
 * Two-argument calls are kept, so the transform is idempotent; nested records are rewritten too.
 */
function fixZodRecordSingleArg(content) {
  const needle = 'z.record(';
  let output = '';
  let cursor = 0;

  while (true) {
    const start = content.indexOf(needle, cursor);
    if (start === -1) {
      output += content.slice(cursor);
      break;
    }

    // Copy everything up to but not including 'z.record('
    output += content.slice(cursor, start);

    // Parse argument list until matching ')'
    let i = start + needle.length; // points at first char after '('
    let parenDepth = 1; // we are inside the first '('
    let inSingle = false;
    let inDouble = false;
    let inTemplate = false;
    let prevChar = '';
    let sawTopLevelComma = false;

    // Capture raw args for possible rewrite
    const argsStart = i;

    while (i < content.length && parenDepth > 0) {
      const ch = content[i];

      // Handle string/template contexts to ignore commas inside them
      if (!inDouble && !inTemplate && ch === "'" && prevChar !== '\\') {
        inSingle = !inSingle;
      } else if (!inSingle && !inTemplate && ch === '"' && prevChar !== '\\') {
        inDouble = !inDouble;
      } else if (!inSingle && !inDouble && ch === '`' && prevChar !== '\\') {
        inTemplate = !inTemplate;
      }

      if (!inSingle && !inDouble && !inTemplate) {
        if (ch === '(') parenDepth += 1;
        else if (ch === ')') parenDepth -= 1;
        else if (ch === ',' && parenDepth === 1) {
          // Comma at top-level of z.record call => already has two args
          sawTopLevelComma = true;
        }
      }

      if (parenDepth === 0) break;
      prevChar = ch;
      i += 1;
    }

    const args = fixZodRecordSingleArg(content.slice(argsStart, i));
    const trimmed = args.trim();

    if (sawTopLevelComma) {
      output += 'z.record(' + args + ')';
    } else {
      output += `z.record(z.string(), ${trimmed.length > 0 ? trimmed : 'z.unknown()'})`;
    }

    cursor = i + 1; // move past closing ')'
  }

  return output;
}

/**
 * Auto-detect integer enums whose descriptions contain string name mappings
 * (e.g. "['Asset' = 1, 'Bundle' = 2]") and convert them to string enums.
 * Mutates the openApiDoc in-place.
 */
function autoFixDescriptionEnums(openApiDoc) {
  const schemas = openApiDoc.components?.schemas || openApiDoc.definitions;
  if (!schemas) return;

  const namePattern = /'(\w+)'\s*=\s*\d+/g;

  for (const [schemaName, schema] of Object.entries(schemas)) {
    const props = schema.properties;
    if (!props) continue;

    for (const [propName, propDef] of Object.entries(props)) {
      if (propDef.type !== 'integer' || !Array.isArray(propDef.enum)) continue;

      const desc = propDef.description || '';
      const matches = [...desc.matchAll(namePattern)];
      if (matches.length === 0) continue;

      const enumNames = matches.map(m => m[1]);
      if (enumNames.length !== propDef.enum.length) continue;

      props[propName] = {
        type: 'string',
        enum: enumNames,
        description: propDef.description,
      };
      console.log(`Auto-fix enum: ${schemaName}.${propName} -> [${enumNames.join(', ')}]`);
    }
  }
}

/**
 * Apply schema overrides from schema_overrides.json to fix incorrect types in the OpenAPI spec.
 * Supports per-endpoint property overrides and "_global" overrides that apply to all endpoints.
 * Two reserved per-endpoint keys handle specs where Roblox has removed data entirely:
 *   "_addSchemas":  component schemas to (re-)define in the spec
 *   "_responses":   map of "METHOD /spec/path" -> JSON schema for the 200 response,
 *                   for operations whose response schema was dropped upstream
 * Mutates the openApiDoc in-place before it's passed to the Zod code generator.
 */
function applySchemaOverrides(openApiDoc, endpointName) {
  const schemas = openApiDoc.components?.schemas || openApiDoc.definitions;
  if (!schemas) return;

  const globalOverrides = schemaOverrides['_global'];
  if (globalOverrides) {
    for (const [schemaName, schema] of Object.entries(schemas)) {
      if (!schema.properties) continue;
      for (const [propName, propOverride] of Object.entries(globalOverrides)) {
        if (propName in schema.properties) {
          schema.properties[propName] = { ...propOverride };
          console.log(`Global override: ${schemaName}.${propName}`);
        }
      }
    }
  }

  const endpointOverrides = schemaOverrides[endpointName];
  if (!endpointOverrides) return;

  const { _addSchemas, _responses, ...propertyOverridesBySchema } = endpointOverrides;

  if (_addSchemas) {
    for (const [schemaName, schema] of Object.entries(_addSchemas)) {
      schemas[schemaName] = schema;
      console.log(`Schema override: ${endpointName} added schema ${schemaName}`);
    }
  }

  if (_responses) {
    for (const [endpointKey, schema] of Object.entries(_responses)) {
      const [method, specPath] = endpointKey.split(' ');
      const op = openApiDoc.paths?.[specPath]?.[method.toLowerCase()];
      if (!op) {
        console.warn(`Response override: "${endpointKey}" not found in ${endpointName}`);
        continue;
      }
      const response = (op.responses ??= {})['200'] ?? (op.responses['200'] = { description: 'OK' });
      response.content = { 'application/json': { schema } };
      console.log(`Response override: ${endpointName} ${endpointKey}`);
    }
  }

  for (const [schemaName, propertyOverrides] of Object.entries(propertyOverridesBySchema)) {
    const schema = schemas[schemaName];
    if (!schema?.properties) {
      console.warn(`Schema override: "${schemaName}" not found in ${endpointName}`);
      continue;
    }

    for (const [propName, propOverride] of Object.entries(propertyOverrides)) {
      if (!(propName in schema.properties)) {
        console.warn(`Schema override: "${schemaName}.${propName}" not found in ${endpointName}`);
        continue;
      }

      schema.properties[propName] = propOverride;
      console.log(`Schema override: ${endpointName} ${schemaName}.${propName}`);
    }
  }
}

function listFilesRecursive(dirPath) {
  const entries = readdirSync(dirPath, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dirPath, entry.name);
    if (entry.isDirectory()) files.push(...listFilesRecursive(full));
    else files.push(full);
  }
  return files;
}

function applyZodRecordFixToFile(filePath) {
  if (!/\.(ts|d\.ts)$/.test(filePath)) return;
  try {
    const original = readFileSync(filePath, 'utf-8');
    let fixed = original;

    if (fixed.includes('z.record(')) {
      fixed = fixZodRecordSingleArg(fixed);
    }

    if (fixed.includes('(user|group)')) {
      fixed = fixUnescapedRegexSlashes(fixed);
    }

    if (fixed.includes('z.enum(') && fixed.includes('.optional().default(')) {
      fixed = fixInvalidEnumDefaults(fixed);
    }

    if (fixed.includes('\\\\/')) {
      fixed = fixDoubleBackslashInRegex(fixed);
    }

    if (fixed !== original) {
      writeFileSync(filePath, fixed, 'utf-8');
      console.log(`Patched ${filePath}`);
    }
  } catch (e) {
    console.warn(`Failed to patch ${filePath}: ${e}`);
  }
}

function applyZodRecordFixInDir(dirPath) {
  try {
    const files = listFilesRecursive(dirPath);
    for (const f of files) applyZodRecordFixToFile(f);
  } catch (e) {
    // Directory may not exist yet
  }
}
// ------------------------------------------------------------------------------------------------

const openCloudV1Apis = [
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/universes-api/v1.json',
    name: 'universes',
    version: 'v1',
  },
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/messaging-service/v1.json',
    name: 'messaging',
    version: 'v1',
  },
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/datastores-api/v1.json',
    name: 'datastores',
    version: 'v1',
  },
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/datastores-api/ordered-v1.json',
    name: 'datastores-ordered',
    version: 'v1',
  },
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/assets/v1.json',
    name: 'assets',
    version: 'v1',
  },
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/asset-permissions-api/v1.json',
    name: 'asset-permissions',
    version: 'v1',
  },
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/developer-products-api/v1.json',
    name: 'developer-products',
    version: 'v1',
  },
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/game-passes-http-service/v1.json',
    name: 'game-passes',
    version: 'v1',
  },
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/open-eval-api/v1.json',
    name: 'open-eval',
    version: 'v1',
  },
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/secrets-store-service/v1.json',
    name: 'secrets-store',
    version: 'v1',
  },
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/toolbox-service/v1.json',
    name: 'toolbox',
    version: 'v1',
  }
];

const openCloudV2Apis = [
  {
    url: 'https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/cloud.docs.json',
    name: 'cloud',
    version: 'v2',
    baseUrl: 'https://apis.roblox.com'
  }
];

async function downloadGithubRawFile(githubUrl) {
  const rawUrl = githubUrl
    .replace('github.com', 'raw.githubusercontent.com')
    .replace('/blob/', '/');

  console.log(`Downloading ${rawUrl}`);
  const response = await fetch(rawUrl);
  return await response.json();
}

async function processOpenCloudApi(apiDef) {
  console.log(`Processing OpenCloud API: ${apiDef.name} ${apiDef.version}`);

  const outputFolder = `${FOLDER_OPENCLOUD}/${apiDef.version}`;
  ensureDirExists(outputFolder);

  const outputPath = `${outputFolder}/${apiDef.name}.ts`;
  const previousContent = existsSync(outputPath) ? readFileSync(outputPath, 'utf-8') : null;

  try {
    const openApiDoc = await downloadGithubRawFile(apiDef.url);

    if (apiDef.name === 'assets' || apiDef.name === 'universes') {
      const paths = openApiDoc.paths;
      for (const path in paths) {
        if (!path.includes(':')) {
          continue
        }
        for (const method in paths[path]) {
          if (paths[path][method].operationId) {
            continue
          }
          // Create a simple operationId from the method and path
          const segments = path
            .split('/')
            .filter(Boolean)
            .map(s => s.replace(/^:/, ''))
            .join('_');
          paths[path][method].operationId = `${method}_${segments}`;
        }
      }
    }

    autoFixDescriptionEnums(openApiDoc);

    // Extract base URL from the OpenAPI spec's servers array, falling back to apiDef.baseUrl
    const baseUrl = openApiDoc.servers?.[0]?.url?.replace(/\/+$/, '') || apiDef.baseUrl;

    await generateZodClientFromOpenAPI({
      openApiDoc,
      templatePath: './opencloud_template.hbs',
      distPath: `${outputFolder}/${apiDef.name}.ts`,
      handlebars,
      options: {
        baseUrl,
        withDeprecatedEndpoints: true,
        withImplicitRequiredProps: true,
        withDefaultValues: true,
        endpointDefinitionRefiner: (defaultDefinition, operation) => {
          const refined = { ...defaultDefinition };

          const scopes = operation['x-roblox-scopes'];
          if (scopes?.length) {
            refined.scopes = scopes.map(s => s.name);
          }

          const stability = operation['x-roblox-stability'] || operation['x-visibility'];
          if (stability) {
            refined.stability = stability;
          }

          const opName = operation['x-roblox-cloud-api-operation-name'];
          if (opName) {
            refined.operationName = opName;
          }

          const luaEq = operation['x-roblox-lua-equivalent'];
          if (luaEq) {
            refined.luaEquivalent = luaEq;
          }

          const engineUsability = operation['x-roblox-engine-usability'];
          if (engineUsability) {
            refined.engineUsability = engineUsability;
          }

          const alternatives = operation['x-roblox-recommended-alternatives'];
          if (alternatives?.length) {
            refined.recommendedAlternatives = alternatives;
          }

          return refined;
        },
      },
    });

    // Attach typed result schemas to long-running-operation endpoints
    applyOperationResultSchemas(`${outputFolder}/${apiDef.name}.ts`, openApiDoc);

    // Apply Zod v4 record fix to the generated file before copying to lib
    applyZodRecordFixToFile(`${outputFolder}/${apiDef.name}.ts`);

    // Append any manual patches for endpoints missing from Roblox's docs
    applyEndpointPatch(`${outputFolder}/${apiDef.name}.ts`, `opencloud-${apiDef.name}-${apiDef.version}`);

    warnOnDegradedEndpoints(outputPath, previousContent);

    // Copy to lib directory for distribution
    ensureDirExists(`./lib/opencloud/${apiDef.version}`);
    writeFileSync(
      `./lib/opencloud/${apiDef.version}/${apiDef.name}.d.ts`,
      readFileSync(`${outputFolder}/${apiDef.name}.ts`, 'utf-8')
    );

    console.log(`Successfully generated ${apiDef.name} ${apiDef.version}`);
  } catch (error) {
    console.error(`Error generating OpenCloud API for ${apiDef.name} ${apiDef.version}: ${error}`);
  }
}

/**
 * Roblox types long-running-operation endpoints' `response` as `Operation`, whose `response`
 * field is an opaque `GoogleProtobufAny` — so the concrete result shape is never emitted. But
 * each such operation carries an `x-long-running-operation-parameters` extension naming the real
 * result schema. This attaches that schema to the endpoint as `resultResponse: <Schema>`, so
 * `pollOperation` / `fetchApiOperation` can type and validate the result without a manual schema.
 *
 * Mutates the generated file in place. Idempotent.
 */
function applyOperationResultSchemas(outputPath, openApiDoc) {
  if (!/\.(ts|d\.ts)$/.test(outputPath)) return;

  // Map each LRO endpoint (by generated-style "METHOD /path") to its result schema name.
  const resultNameByEndpoint = {};
  const resultNames = new Set();
  for (const [specPath, methods] of Object.entries(openApiDoc.paths || {})) {
    for (const [method, op] of Object.entries(methods)) {
      if (!op || typeof op !== 'object' || Array.isArray(op)) continue;
      const ref = op['x-long-running-operation-parameters']?.response?.$ref;
      if (!ref) continue;
      const name = ref.split('/').pop();
      const genPath = specPath.replace(/\{([^}]+)\}/g, ':$1');
      resultNameByEndpoint[`${method.toUpperCase()} ${genPath}`] = name;
      resultNames.add(name);
    }
  }
  if (resultNames.size === 0) return;

  // These result schemas are unreferenced elsewhere, so the generator never emitted them.
  // Re-run the Zod conversion over a synthetic doc that references each one to obtain their
  // (transitively-complete) Zod source, reusing the same generator for correct naming/nesting.
  const synthPaths = {};
  for (const name of resultNames) {
    synthPaths[`/__lro__/${name}`] = {
      get: {
        operationId: `__lro_${name}`,
        responses: { 200: { description: 'result', content: { 'application/json': { schema: { $ref: `#/components/schemas/${name}` } } } } },
      },
    };
  }
  const ctx = getZodClientTemplateContext({ ...openApiDoc, paths: synthPaths }, { withImplicitRequiredProps: true });

  let file = readFileSync(outputPath, 'utf-8');
  const existingConsts = new Set([...file.matchAll(/^const (\w+)\b/gm)].map((m) => m[1]));

  // Inject only schemas not already declared, preserving the generator's dependency order.
  // A result schema is only referenceable if it's emitted as a named const — the generator
  // inlines primitive/array schemas instead, so track which names are actually available.
  const availableResultNames = new Set(existingConsts);
  const injections = [];
  for (const [name, zodSource] of Object.entries(ctx.schemas)) {
    availableResultNames.add(name);
    if (existingConsts.has(name)) continue;
    injections.push(`const ${name} = ${zodSource.replace(/\.passthrough\(\)/g, '')};`);
  }
  if (injections.length) {
    // Insert after the top-of-file schema block but before the first endpoint's JSDoc, so the
    // comment stays attached to its endpoint. Schemas carry no `/**`, so the first `/**` in the
    // file marks the first endpoint's doc comment.
    const firstDoc = file.indexOf('\n/**');
    const firstExport = file.indexOf('\nexport const');
    let insertAt = file.length;
    if (firstDoc !== -1 && (firstExport === -1 || firstDoc < firstExport)) insertAt = firstDoc + 1;
    else if (firstExport !== -1) insertAt = firstExport + 1;
    file = file.slice(0, insertAt) + injections.join('\n') + '\n\n' + file.slice(insertAt);
  }

  // Attach `resultResponse: <Schema>` to each matching endpoint block. Long endpoint names
  // get line-wrapped by the generator's formatter, either as `=\n  endpoint({` with an
  // indented `});` or as `endpoint(\n  {` closed by `}\n);`, so the declaration, the opening
  // brace and the closing brace must all tolerate arbitrary whitespace.
  file = file.replace(/export const \w+ =\s*endpoint\(\s*\{[\s\S]*?\n[ \t]*\}\s*\);/g, (block) => {
    if (/resultResponse:/.test(block)) return block;
    const path = block.match(/path:\s*['"]([^'"]+)['"]/)?.[1];
    const method = block.match(/method:\s*['"]([^'"]+)['"]/)?.[1];
    if (!path || !method) return block;
    const resultName = resultNameByEndpoint[`${method.toUpperCase()} ${path}`];
    if (!resultName || !availableResultNames.has(resultName)) return block;
    return block.replace(/(\n([ \t]*)response:[^\n]*\n)/, (line, _full, indent) => `${line}${indent}resultResponse: ${resultName},\n`);
  });

  writeFileSync(outputPath, file, 'utf-8');
  console.log(`Applied operation result schemas to ${outputPath} (${injections.length} schema(s) injected)`);
}

/**
 * Compare a freshly generated endpoints file against its previous content and warn loudly
 * when data was lost: a response degrading to z.void(), a resultResponse disappearing, or an
 * endpoint vanishing entirely. Roblox periodically strips schemas from its published specs,
 * which would otherwise silently propagate into the generated output.
 */
function warnOnDegradedEndpoints(outputPath, oldContent) {
  if (!oldContent) return;
  const newContent = readFileSync(outputPath, 'utf-8');

  const extractEndpoints = (content) => {
    const map = new Map();
    for (const m of content.matchAll(/export const (\w+)\s*=\s*endpoint\(\s*\{[\s\S]*?\n[ \t]*\}\s*\);/g)) {
      map.set(m[1], {
        response: m[0].match(/\n[ \t]*response:\s*(.+?),?\n/)?.[1],
        hasResultResponse: /resultResponse:/.test(m[0]),
      });
    }
    return map;
  };

  const oldEndpoints = extractEndpoints(oldContent);
  const newEndpoints = extractEndpoints(newContent);
  const degraded = [];
  for (const [name, oldE] of oldEndpoints) {
    const newE = newEndpoints.get(name);
    if (!newE) {
      degraded.push(`${name}: endpoint removed (add it to patches/ if it still works)`);
      continue;
    }
    if (oldE.response && oldE.response !== 'z.void()' && newE.response === 'z.void()') {
      degraded.push(`${name}: response ${oldE.response} -> z.void()`);
    }
    if (oldE.hasResultResponse && !newE.hasResultResponse) {
      degraded.push(`${name}: resultResponse dropped`);
    }
  }

  if (degraded.length) {
    console.warn(`\n!! DATA LOSS in ${outputPath} — upstream spec was likely stripped; fix via schema_overrides.json or patches/ instead of shipping this:`);
    for (const d of degraded) console.warn(`  - ${d}`);
    console.warn('');
  }
}

/**
 * Appends contents of patches/<fileName>.ts to the generated endpoint file, if it exists.
 * Use this to preserve endpoints that Roblox has removed from their public API docs
 * but which still work in practice.
 */
function applyEndpointPatch(outputPath, fileName) {
  const patchPath = `patches/${fileName}.ts`;
  if (!existsSync(patchPath)) return;
  const patch = readFileSync(patchPath, 'utf-8');
  const existing = readFileSync(outputPath, 'utf-8');
  writeFileSync(outputPath, existing.trimEnd() + '\n\n' + patch, 'utf-8');
  console.log(`Applied patch: ${patchPath}`);
}

console.log('Generating OpenAPI files from Swagger files...');
const urls = readFileSync('urls.txt', 'utf-8')
  .split('\n')
  .filter((url) => url.trim() !== '');
Promise.all(
  urls.map((url) =>
    limit(async () => {
      if (url.trim()) {
        console.log(`Converting ${url}`);
        const endpointName = url.match(/\/legacy\/([^/]+)\/v\d+/)[1];
        const apiName = url.split('/').slice(-1)[0].replace(/\.json/, '');
        await promisify(exec)(
          `java -jar swagger-codegen-cli-3.0.42.jar generate -l openapi-yaml -i ${url} -o "${FOLDER_OPENAPI}/${endpointName}${apiName}"`,
        );
      }
    }),
  ),
).then(async () => {
  console.log('Generating Zodios endpoints...');

  // Create necessary directories
  ensureDirExists(FOLDER_ZODIOS);
  ensureDirExists(`${FOLDER_OPENCLOUD}/v1`);
  ensureDirExists(`${FOLDER_OPENCLOUD}/v2`);
  ensureDirExists('./lib/opencloud/v1');
  ensureDirExists('./lib/opencloud/v2');

  const openApiFiles = readdirSync(FOLDER_OPENAPI).filter((file) => {
    const folderContents = readdirSync(`${FOLDER_OPENAPI}/${file}`);
    return folderContents.some((file) => file.endsWith('.yaml'));
  });

  await Promise.all(openApiFiles.map(async (folder) => {
    console.log(`Generating Zodios for ${folder}`);

    const fileName = basename(folder, '.yaml');
    const matchingUrl = urls.find((url) => {
      const apiVersion = url.match(/\/v(\d+)/)[1];
      // new url is "https://prod.docsiteassets.roblox.com/assets/en-us/cloud/legacy/${fileName.replace(/v\d+$/, '')}/v${apiVersion}"
      return url.includes(`https://prod.docsiteassets.roblox.com/assets/en-us/cloud/legacy/${fileName.replace(/v\d+$/, '')}/v${apiVersion}`);
    });

    if (matchingUrl) {
      const subdomain = matchingUrl.match(/\/legacy\/([^/]+)\/v\d+/)[1];
      const domain = 'roblox.com';
      const outputPath = `${FOLDER_ZODIOS}/${fileName}.ts`;
      const previousContent = existsSync(outputPath) ? readFileSync(outputPath, 'utf-8') : null;
      try {
        const openApiDoc = await parser.parse(`${FOLDER_OPENAPI}/${folder}/openapi.yaml`);
        autoFixDescriptionEnums(openApiDoc);
        applySchemaOverrides(openApiDoc, fileName);
        await generateZodClientFromOpenAPI({
          openApiDoc: openApiDoc,
          templatePath: './template.hbs',
          distPath: `${FOLDER_ZODIOS}/${fileName}.ts`,
          handlebars,
          options: {
            baseUrl: `https://${subdomain}.${domain}`,
            withDeprecatedEndpoints: true,
            withImplicitRequiredProps: true,
            withDefaultValues: true,
            withAlias: (path, method, OpenAPIOperation) => {
              // Returns a string that will be used as the alias for the endpoint
              // Example: GET /v1/private-servers/enabled-in-universe/:universeId => getPrivateServersEnabledInUniverse
              const url = path.replace(/\/v\d+\//, '/').replace(/\/:(\w+)/g, '/$1');
              const urlParts = url.split(/[/-]/).filter((part) => part !== '');
              const methodParts = method.split(' ');
              const methodPart = methodParts[0].toLowerCase();
              const endpointName = urlParts
                .map((part) => part.replace(/(\w)(\w*)/, (g0, g1, g2) => g1.toUpperCase() + g2.toLowerCase()))
                .join('')
                .replace(/[{}]/g, '');
              return `${methodPart}${endpointName}`;
            },
          },
        });
        // Apply Zod v4 record fix to the generated endpoint file
        applyZodRecordFixToFile(`${FOLDER_ZODIOS}/${fileName}.ts`);
        // Append any manual patches for endpoints removed from Roblox's docs
        applyEndpointPatch(`${FOLDER_ZODIOS}/${fileName}.ts`, fileName);
        warnOnDegradedEndpoints(outputPath, previousContent);
      } catch (error) {
        console.error(`Error generating Zodios for ${folder}: ${error}`);
      }
    }
    return folder;
  }));

  // Take all the endpoint files and move them to ./lib/endpoints but renamed to their name plus .d.ts
  const endpointFiles = readdirSync(FOLDER_ZODIOS).filter((file) => file.endsWith('.ts'));
  endpointFiles.forEach((file) => {
    const fileName = basename(file, '.ts');
    ensureDirExists('./lib/endpoints');
    writeFileSync(`./lib/endpoints/${fileName}.d.ts`, readFileSync(`./src/endpoints/${fileName}.ts`, 'utf-8'));
  });

  // Process OpenCloud APIs
  console.log('Generating OpenCloud API endpoints...');
  await Promise.all([
    ...openCloudV1Apis.map(apiDef => processOpenCloudApi(apiDef)),
    ...openCloudV2Apis.map(apiDef => processOpenCloudApi(apiDef))
  ]);

  // Final sweep: ensure all generated files (src and lib) are patched
  applyZodRecordFixInDir(FOLDER_ZODIOS);
  applyZodRecordFixInDir(FOLDER_OPENCLOUD);
  applyZodRecordFixInDir('./lib/endpoints');
  applyZodRecordFixInDir('./lib/opencloud');

  console.log('All endpoints generated successfully!');
});