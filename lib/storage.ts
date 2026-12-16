// Cloudflare R2 Storage using native fetch + AWS Signature V4
// Replaced AWS SDK to reduce bundle size for Edge Runtime

interface StorageConfig {
  endpoint: string;
  region: string;
  accessKey: string;
  secretKey: string;
}

// AWS Signature V4 签名算法
async function createSignature(
  secretKey: string,
  dateStamp: string,
  regionName: string,
  serviceName: string,
  stringToSign: string
): Promise<string> {
  const kSecret = "AWS4" + secretKey;
  const kDate = await hmacSha256Raw(kSecret, dateStamp);
  const kRegion = await hmacSha256Raw(kDate, regionName);
  const kService = await hmacSha256Raw(kRegion, serviceName);
  const kSigning = await hmacSha256Raw(kService, "aws4_request");
  return await hmacSha256(kSigning, stringToSign);
}

// HMAC SHA256（返回 hex 字符串）
async function hmacSha256(key: string | ArrayBuffer, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyBuffer = typeof key === 'string' ? encoder.encode(key) : key;
  const messageBuffer = encoder.encode(message);
  
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageBuffer);
  return Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// HMAC SHA256（返回 ArrayBuffer，用于签名链）
async function hmacSha256Raw(key: string | ArrayBuffer, message: string): Promise<ArrayBuffer> {
  const encoder = new TextEncoder();
  const keyBuffer = typeof key === 'string' ? encoder.encode(key) : key;
  const messageBuffer = encoder.encode(message);
  
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  return await crypto.subtle.sign('HMAC', cryptoKey, messageBuffer);
}

// SHA256 哈希计算
function sha256(data: string): Promise<string> {
  const encoder = new TextEncoder();
  return crypto.subtle.digest('SHA-256', encoder.encode(data))
    .then(hash => {
      return Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    });
}

// SHA256 从 ArrayBuffer
async function sha256FromArrayBuffer(data: ArrayBuffer): Promise<string> {
  const buffer = new Uint8Array(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// Edge Runtime 兼容的 base64 解码
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const buffer = new ArrayBuffer(bytes.length);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

// URI 路径编码（保留斜杠）
function encodeURIPath(path: string): string {
  return path.split('/').map(segment => encodeURIComponent(segment)).join('/');
}

// 构建 Canonical Request
function getCanonicalRequest(
  method: string,
  uri: string,
  queryString: string,
  headers: Record<string, string>,
  payloadHash: string
): string {
  const canonicalHeaders = Object.keys(headers)
    .sort()
    .map(key => `${key.toLowerCase()}:${headers[key].trim()}\n`)
    .join('');
  
  const signedHeaders = Object.keys(headers)
    .sort()
    .map(key => key.toLowerCase())
    .join(';');
  
  return `${method}\n${uri}\n${queryString}\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
}

// 构建 String to Sign
function getStringToSign(
  timestamp: string,
  credentialScope: string,
  canonicalRequestHash: string
): string {
  return `AWS4-HMAC-SHA256\n${timestamp}\n${credentialScope}\n${canonicalRequestHash}`;
}

// 签名请求
async function signRequest(
  method: string,
  uri: string,
  queryString: string,
  headers: Record<string, string>,
  payload: string | ArrayBuffer,
  accessKey: string,
  secretKey: string,
  region: string,
  service: string = 's3'
): Promise<Record<string, string>> {
  const now = new Date();
  const dateStamp = now.toISOString().slice(0, 10).replace(/-/g, '');
  const timestamp = now.toISOString().replace(/[:\-]|\.\d{3}/g, '');
  
  // 在签名计算之前添加 x-amz-date header
  const headersWithDate = {
    ...headers,
    'x-amz-date': timestamp,
  };
  
  // 计算 payload hash
  let payloadHash: string;
  if (typeof payload === 'string') {
    payloadHash = await sha256(payload);
  } else {
    payloadHash = await sha256FromArrayBuffer(payload);
  }
  
  // 构建 canonical request
  const canonicalRequest = getCanonicalRequest(method, uri, queryString, headersWithDate, payloadHash);
  
  // 构建 string to sign
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const canonicalRequestHash = await sha256(canonicalRequest);
  const stringToSign = getStringToSign(timestamp, credentialScope, canonicalRequestHash);
  
  // 计算签名
  const signature = await createSignature(secretKey, dateStamp, region, service, stringToSign);
  
  // 添加 Authorization header
  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${Object.keys(headersWithDate).sort().map(k => k.toLowerCase()).join(';')}, Signature=${signature}`;
  
  return {
    ...headersWithDate,
    'Authorization': authorization,
  };
}

export function newStorage(config?: StorageConfig) {
  return new Storage(config);
}

export class Storage {
  private endpoint: string;
  private region: string;
  private accessKey: string;
  private secretKey: string;

  constructor(config?: StorageConfig) {
    this.endpoint = config?.endpoint || process.env.STORAGE_ENDPOINT || "";
    this.region = config?.region || process.env.STORAGE_REGION || "auto";
    this.accessKey = config?.accessKey || process.env.STORAGE_ACCESS_KEY || "";
    this.secretKey = config?.secretKey || process.env.STORAGE_SECRET_KEY || "";
  }

  async uploadFile({
    body,
    key,
    contentType,
    bucket,
    onProgress,
    disposition = "inline",
  }: {
    body: ArrayBuffer | Uint8Array;
    key: string;
    contentType?: string;
    bucket?: string;
    onProgress?: (progress: number) => void;
    disposition?: "inline" | "attachment";
  }) {
    if (!bucket) {
      bucket = process.env.STORAGE_BUCKET || "";
    }

    if (!bucket) {
      throw new Error("Bucket is required");
    }

    // 转换 body 为 ArrayBuffer
    let bodyBuffer: ArrayBuffer;
    if (body instanceof ArrayBuffer) {
      bodyBuffer = body;
    } else if (body instanceof Uint8Array) {
      const sliced = body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength);
      if (sliced instanceof SharedArrayBuffer) {
        const newBuffer = new ArrayBuffer(sliced.byteLength);
        new Uint8Array(newBuffer).set(new Uint8Array(sliced));
        bodyBuffer = newBuffer;
      } else {
        bodyBuffer = sliced;
      }
    } else {
      throw new Error('Invalid body type. Expected ArrayBuffer or Uint8Array');
    }

    // 构建 URI (S3 兼容格式: /bucket/key)
    const uri = encodeURIPath(`/${bucket}/${key}`);
    const queryString = '';
    
    // 解析 endpoint URL
    const endpointUrl = new URL(this.endpoint);
    const hostname = endpointUrl.hostname;
    
    // 构建 headers
    const headers: Record<string, string> = {
      'Host': hostname,
      'Content-Length': bodyBuffer.byteLength.toString(),
      'Content-Disposition': disposition === 'attachment' ? `attachment; filename="${key.split('/').pop()}"` : 'inline',
    };
    
    if (contentType) {
      headers['Content-Type'] = contentType;
    }

    // 计算 payload hash（用于签名和 x-amz-content-sha256 header）
    const payloadHash = await sha256FromArrayBuffer(bodyBuffer);
    
    // 添加 x-amz-content-sha256 header（S3 要求）
    headers['x-amz-content-sha256'] = payloadHash;

    // 签名请求
    const signedHeaders = await signRequest(
      'PUT',
      uri,
      queryString,
      headers,
      bodyBuffer,
      this.accessKey,
      this.secretKey,
      this.region
    );

    // 发送请求
    const url = `${this.endpoint}/${bucket}/${key}`;
    const response = await fetch(url, {
      method: 'PUT',
      headers: signedHeaders,
      body: bodyBuffer,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Upload failed: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const location = response.headers.get('Location') || url;
    
    return {
      location,
      bucket,
      key,
      filename: key.split("/").pop(),
      url: process.env.STORAGE_DOMAIN
        ? `${process.env.STORAGE_DOMAIN}/${key}`
        : location,
    };
  }

  async downloadAndUpload({
    url,
    key,
    bucket,
    contentType,
    disposition = "inline",
  }: {
    url: string;
    key: string;
    bucket?: string;
    contentType?: string;
    disposition?: "inline" | "attachment";
  }) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    if (!response.body) {
      throw new Error("No body in response");
    }

    const arrayBuffer = await response.arrayBuffer();

    return this.uploadFile({
      body: arrayBuffer,
      key,
      bucket,
      contentType,
      disposition,
    });
  }
}
