import 'dotenv/config';

const nodeEnv = process.env['NODE_ENV'] ?? 'development';

const getAllowedList = (list: string): string[] => {
    try {
         return list.split(",").map(item => item.trim());
    } catch (_error) {
       console.error("Error: allowedList could not be get from env configuration!");
       return [];
    }
}

export const config = {
  port: parseInt(process.env['PORT'] ?? '4000', 10),
  nodeEnv,
  isDev: nodeEnv === 'development',
  allowedOrigin: getAllowedList(process.env.ALLOWED_ORIGIN as string)
};
