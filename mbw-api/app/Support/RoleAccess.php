<?php
namespace App\Support;
use Illuminate\Support\Facades\DB;

// A renamed role keeps the permission of its old name
class RoleAccess {
    public static function map(): array {
        return json_decode(DB::table('settings')->where('key', 'role-access')->value('value') ?? '[]', true);
    }
    public static function of(string $role): string {
        return self::map()[$role]
            ?? (in_array($role, ['Admin', 'Service Advisor']) ? $role : 'Auditor');
    }
    public static function save(array $map): void {
        DB::table('settings')->updateOrInsert(['key' => 'role-access'], ['value' => json_encode((object) $map)]);
    }
}
