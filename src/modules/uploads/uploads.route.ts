import type { Request, Response } from 'express';
import { Router } from 'express';

import { sendSuccess } from '@/common/http/response';
import { asyncHandler } from '@/common/utils/async-handler';
import { upload } from '@/common/storage/upload';
import { authenticate } from '@/shared/middleware/auth';

export const uploadsRouter = Router();
uploadsRouter.use(authenticate);

uploadsRouter.post(
  '/image',
  upload.single('image'),
  asyncHandler(async (req: Request, res: Response) => {
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Image uploaded successfully',
      data: req.file,
    });
  }),
);

uploadsRouter.post(
  '/multiple',
  upload.array('images', 10),
  asyncHandler(async (req: Request, res: Response) => {
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Images uploaded successfully',
      data: req.files,
    });
  }),
);
