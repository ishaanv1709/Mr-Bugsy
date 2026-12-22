<?php
spl_autoload_register(function ($name) {
    $parts = explode('\\', $name);
    $first = array_shift($parts);
    if (is_dir(getcwd().'/app/'.$first)) {
        $base = getcwd().'/app/'.$first.'/';
    } elseif (is_dir(getcwd().'/app/'.($parts[0] ?? '') ) && is_file(getcwd().'/app/'.implode('/', $parts).'.php')) {
        $base = getcwd().'/app/';
    } elseif ($first === 'OCA') {
        array_shift($parts);
        $base = getcwd() . '/lib/';
        if (strtolower($parts[0] ?? '') === 'tests') {
            array_shift($parts);
            $base = getcwd() . '/tests/';
        }
    } else {
        $base = ['OCP'=>'/work/nc/lib/public/', 'OC'=>'/work/nc/lib/private/', 'Test'=>'/work/nc/tests/lib/'][$first] ?? null;
    }
    if ($base && preg_match('/^[A-Za-z0-9_\/]+$/', implode('/', $parts))) {
        $file = $base . implode('/', $parts) . '.php';
        if (is_file($file)) require_once $file;
    }
});

register_shutdown_function(static function () {file_put_contents('/work/reached', implode("\n",get_included_files()));});
