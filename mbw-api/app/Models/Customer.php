<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class Customer extends Model {
    public $timestamps = false;
    protected $guarded = [];
    protected $casts = ['extra' => 'array', 'points' => 'float'];
    public const COLUMNS = ['id', 'code', 'name', 'phone', 'tier', 'points'];

    // React object <-> database row; unknown fields are kept in "extra"
    public static function saveFromApp(array $c): void {
        $row = array_intersect_key($c, array_flip(self::COLUMNS));
        $row['extra'] = array_diff_key($c, $row);
        static::updateOrCreate(['id' => $c['id']], $row);
    }
    public function toApp(): array {
        return array_merge($this->extra ?? [], $this->only(self::COLUMNS));
    }
}
