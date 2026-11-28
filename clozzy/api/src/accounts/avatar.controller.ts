import {
  BadRequestException,
  Controller,
  Delete,
  HttpCode,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { CurrentAuth, type AuthContext } from '../auth/current-auth.decorator'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { AccountDto } from './account.dto'
import { AccountsService } from './accounts.service'

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024

@ApiTags('me')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('me/avatar')
export class AvatarController {
  constructor(private readonly accounts: AccountsService) {}

  @Post()
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @ApiOkResponse({ type: AccountDto })
  // o guard roda antes: sem token válido o arquivo nem é lido
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: AVATAR_MAX_BYTES, files: 1, fields: 0 } }))
  upload(@CurrentAuth() auth: AuthContext, @UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException({ code: 'validation_error', message: 'Envie a imagem no campo "file".' })
    }
    return this.accounts.replaceAvatar(auth.accountId, file.buffer)
  }

  @Delete()
  @ApiOkResponse({ type: AccountDto })
  remove(@CurrentAuth() auth: AuthContext) {
    return this.accounts.removeAvatar(auth.accountId)
  }
}
