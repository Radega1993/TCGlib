import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, Max, Min } from 'class-validator';

export class OwnedCountsQueryDto {
  @Transform(({ value }) => {
    const raw = Array.isArray(value) ? value.join(',') : String(value ?? '');
    return [
      ...new Set(
        raw
          .split(',')
          .map((part) => Number(part.trim()))
          .filter((id) => Number.isInteger(id) && id > 0),
      ),
    ];
  })
  @IsArray()
  @ArrayMaxSize(60)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(100_000_000, { each: true })
  ids: number[] = [];
}
