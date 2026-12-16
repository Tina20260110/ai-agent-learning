import {
    IsString,
    IsNotEmpty,
    Matches,
    MaxLength,
} from "class-validator";

export class CreateSessionDto {
    @IsString()
    @IsNotEmpty()
    @Matches(/\S/, {
        message: "title 不能只包含空白字符",
    })
    @MaxLength(100)
    title!: string;
}